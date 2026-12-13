-- B07-04 (slice 2): booking cancellation (API-18).
-- pending_payment -> cancelled (the owned hold is released);
-- confirmed -> cancellation_requested + one pending cancellation request (slot kept,
-- decision and any refund are separate admin work). Customers act with their session;
-- guests need their booking grant plus a fresh step-up (10 minutes, same booking).
-- Lock order (INVARIANTS.md): account -> guest grant -> idempotency -> worker profile
-- -> worker/date slot -> booking -> cancellation request -> audit.
-- New SQLSTATE: WB403 = guest step-up required.

grant create on schema app_private, app_api to wb_booking_owner;

grant select (step_up_at) on app_private.guest_grants to wb_booking_owner;
grant update (status, cancelled_at) on app_private.bookings to wb_booking_owner;
grant select (id, booking_id, status), insert (booking_id, reason) on app_private.cancellation_requests to wb_booking_owner;

-- Only these two transitions. FOR UPDATE applies USING too, so only cancellable rows lock.
create policy booking_cancel on app_private.bookings for update to wb_booking_owner
  using (status in ('pending_payment', 'confirmed'))
  with check (status = 'cancelled' and cancelled_at is not null
              or status = 'cancellation_requested' and cancelled_at is null);
-- Release of the booking's own hold.
create policy booking_release on app_private.worker_day_slots for update to wb_booking_owner
  using (kind = 'held') with check (kind = 'open' and booking_id is null and hold_expires_at is null);
create policy booking_read on app_private.cancellation_requests for select to wb_booking_owner using (true);
create policy booking_request on app_private.cancellation_requests for insert to wb_booking_owner
  with check (status = 'pending' and resolved_at is null and resolved_by is null);
-- Idempotency now covers create and cancel.
drop policy booking_insert on app_private.idempotency_requests;
drop policy booking_update on app_private.idempotency_requests;
create policy booking_insert on app_private.idempotency_requests for insert to wb_booking_owner
  with check (operation in ('booking.create', 'booking.cancel') and resource_id is null);
create policy booking_update on app_private.idempotency_requests for update to wb_booking_owner
  using (operation in ('booking.create', 'booking.cancel')) with check (resource_id is not null);

create function app_api.booking_cancel(p_booking uuid, p_auth_user_id uuid, p_grant_digest text, p_idempotency_key text,
                                       p_fingerprint text, p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_account uuid;
  g record;
  b record;
  idem record;
  v_kind app_private.slot_kind;
  v_request uuid;
  v_status text;
  v_reason text := pg_catalog.btrim(coalesce(p_reason, ''));
begin
  if p_booking is null or (p_auth_user_id is null) = (p_grant_digest is null)
     or p_idempotency_key !~ '^[A-Za-z0-9._-]{16,128}$' or coalesce(p_fingerprint, '') = ''
     or pg_catalog.char_length(v_reason) not between 1 and 1000 then
    raise exception 'invalid input' using errcode = '22023';
  end if;

  -- 1/2. Actor.
  select null::uuid as id, null::uuid as guest_id, null::uuid as booking_id, null::timestamptz as step_up_at into g;
  if p_auth_user_id is not null then
    select a.id into v_account from app_private.accounts a
      where a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active' for share;
    if v_account is null then
      raise exception 'not found' using errcode = 'P0002';
    end if;
  else
    select gg.id, gg.guest_id, gg.booking_id, gg.step_up_at into g from app_private.guest_grants gg
      join app_private.guest_principals gp on gp.id = gg.guest_id and gp.revoked_at is null
      where gg.token_digest = p_grant_digest and gg.scope = 'booking' and gg.revoked_at is null
        and gg.expires_at > pg_catalog.now()
      for update of gg;
    if g.id is null or g.booking_id is distinct from p_booking then
      raise exception 'not found' using errcode = 'P0002';
    end if;
  end if;

  select bk.customer_id, bk.guest_id, bk.worker_id, bk.event_date into b from app_private.bookings bk where bk.id = p_booking;
  if not found or (v_account is not null and b.customer_id is distinct from v_account)
     or (v_account is null and b.guest_id is distinct from g.guest_id) then
    raise exception 'not found' using errcode = 'P0002';  -- generic for others' bookings
  end if;

  -- 3. Idempotency (replay is checked before the step-up so a retried request still answers).
  if v_account is not null then
    insert into app_private.idempotency_requests (actor_account_id, operation, request_key, request_fingerprint, expires_at)
      values (v_account, 'booking.cancel', p_idempotency_key, p_fingerprint, pg_catalog.now() + interval '30 days')
      on conflict (actor_account_id, operation, request_key) where actor_account_id is not null do nothing;
    select id, request_fingerprint, resource_id, outcome_code into idem from app_private.idempotency_requests
      where actor_account_id = v_account and operation = 'booking.cancel' and request_key = p_idempotency_key for update;
  else
    insert into app_private.idempotency_requests (guest_id, operation, request_key, request_fingerprint, expires_at)
      values (g.guest_id, 'booking.cancel', p_idempotency_key, p_fingerprint, pg_catalog.now() + interval '30 days')
      on conflict (guest_id, operation, request_key) where guest_id is not null do nothing;
    select id, request_fingerprint, resource_id, outcome_code into idem from app_private.idempotency_requests
      where guest_id = g.guest_id and operation = 'booking.cancel' and request_key = p_idempotency_key for update;
  end if;
  if idem.resource_id is not null then
    if idem.request_fingerprint is distinct from p_fingerprint or idem.resource_id is distinct from p_booking then
      raise exception 'idempotency conflict' using errcode = 'WB412';
    end if;
    return pg_catalog.jsonb_build_object('bookingId', p_booking, 'status', idem.outcome_code, 'replay', true);
  end if;
  if v_account is null and (g.step_up_at is null or g.step_up_at < pg_catalog.now() - interval '10 minutes') then
    raise exception 'step-up required' using errcode = 'WB403';
  end if;

  -- 4/5. Worker, slot (may expire this booking's own stale hold), booking.
  perform 1 from app_private.worker_profiles w where w.id = b.worker_id for share;
  v_kind := app_private.lock_slot(b.worker_id, b.event_date);
  select bk.id, bk.status into b from app_private.bookings bk where bk.id = p_booking for update;
  if not found then
    raise exception 'booking not cancellable' using errcode = 'WB424';  -- expired, cancelled, requested, completed
  end if;

  if b.status = 'pending_payment' then
    update app_private.bookings set status = 'cancelled', cancelled_at = pg_catalog.now() where id = p_booking;
    update app_private.worker_day_slots set kind = 'open', booking_id = null, hold_expires_at = null
      where booking_id = p_booking and kind = 'held';
    v_status := 'cancelled';
  else
    insert into app_private.cancellation_requests (booking_id, reason) values (p_booking, v_reason) returning id into v_request;
    update app_private.bookings set status = 'cancellation_requested' where id = p_booking;
    v_status := 'cancellation_requested';
  end if;

  update app_private.idempotency_requests set resource_id = p_booking, outcome_code = v_status where id = idem.id;
  insert into app_private.audit_events (actor_kind, account_id, guest_id, action, target_type, target_id, reason_code,
      correlation_id, redacted_meta)
    values (case when v_account is null then 'guest' else 'account' end::app_private.actor_kind, v_account, g.guest_id,
      case when v_status = 'cancelled' then 'booking.cancel' else 'booking.cancellation_request' end, 'booking', p_booking,
      v_status, pg_catalog.gen_random_uuid(),
      pg_catalog.jsonb_build_object('reasonLength', pg_catalog.char_length(v_reason), 'requestId', v_request));
  return pg_catalog.jsonb_build_object('bookingId', p_booking, 'status', v_status, 'replay', false);
end;
$$;

alter function app_api.booking_cancel(uuid, uuid, text, text, text, text) owner to wb_booking_owner;
revoke create on schema app_private, app_api from wb_booking_owner;
revoke all on function app_api.booking_cancel(uuid, uuid, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function app_api.booking_cancel(uuid, uuid, text, text, text, text) to app_mutate;
