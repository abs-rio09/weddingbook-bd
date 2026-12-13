-- B07-03 · Payment attempts, independent validation evidence, single allocation,
-- reconciliation cases and admin reconciliation (PAYMENT.md, INVARIANTS.md;
-- API-19/20/21/22/54/55/56). Provider calls happen in the server, outside any
-- transaction; these routines only persist and decide. Fake/sandbox only: a 'live'
-- environment is refused.
-- Lock order: accounts -> guest grant -> worker profile -> worker_day_slots
-- -> bookings -> payment_attempts -> events/allocations/cases.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'wb_payment_owner') then
    create role wb_payment_owner nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
  end if;
end
$$;
grant wb_payment_owner to postgres;
grant usage on schema app_private, app_api to wb_payment_owner;

grant select (id, auth_user_id, role, status), update (updated_at) on app_private.accounts to wb_payment_owner;
grant select (id, account_id, status), update (updated_at) on app_private.worker_profiles to wb_payment_owner;
grant select (id, guest_id, booking_id, scope, token_digest, expires_at, revoked_at), update (last_seen_at)
  on app_private.guest_grants to wb_payment_owner;
grant select (id, revoked_at) on app_private.guest_principals to wb_payment_owner;
grant select (worker_id, event_date, kind, booking_id, hold_expires_at), update (kind, hold_expires_at)
  on app_private.worker_day_slots to wb_payment_owner;
grant select (id, customer_id, guest_id, worker_id, event_date, status, hold_expires_at, advance_minor, balance_minor,
              total_minor, currency),
      update (status, confirmed_at)
  on app_private.bookings to wb_payment_owner;
grant select (id, booking_id, provider, environment, merchant_tran_id, expected_minor, currency, status,
              provider_validation_id, bank_transaction_id, observed_minor, observed_currency, captured_minor,
              captured_currency, risk_level, verified_at, session_ciphertext, session_expires_at,
              initiation_lease_until, key_version, next_check_at, last_error_code, created_at),
      insert (booking_id, provider, environment, merchant_tran_id, expected_minor, currency, initiation_lease_until,
              next_check_at),
      update (status, provider_validation_id, bank_transaction_id, observed_minor, observed_currency, captured_minor,
              captured_currency, risk_level, verified_at, session_ciphertext, session_expires_at,
              initiation_lease_until, key_version, next_check_at, last_error_code)
  on app_private.payment_attempts to wb_payment_owner;
grant select (id, attempt_id, event_key, source, kind, outcome, received_at),
      insert (attempt_id, event_key, source, kind, redacted_evidence, provider_observed_at, outcome)
  on app_private.payment_events to wb_payment_owner;
grant select (booking_id, attempt_id, allocated_minor), insert (booking_id, attempt_id, allocated_minor)
  on app_private.payment_allocations to wb_payment_owner;
grant select (id, attempt_id, provider_ref, requested_minor, verified_minor, status),
      insert (attempt_id, provider_ref, requested_minor, requested_by)
  on app_private.payment_refunds to wb_payment_owner;
grant select (id, booking_id, attempt_id, reason_code, status, opened_at, resolution_code),
      insert (booking_id, attempt_id, reason_code),
      update (status, resolved_at, resolved_by, resolution_code, note_redacted)
  on app_private.reconciliation_cases to wb_payment_owner;
grant insert (actor_kind, account_id, guest_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
  on app_private.audit_events to wb_payment_owner;

create policy payment_read on app_private.accounts for select to wb_payment_owner using (true);
create policy payment_lock_only on app_private.accounts for update to wb_payment_owner using (true) with check (false);
create policy payment_read on app_private.worker_profiles for select to wb_payment_owner using (true);
create policy payment_lock_only on app_private.worker_profiles for update to wb_payment_owner using (true) with check (false);
create policy payment_read on app_private.guest_principals for select to wb_payment_owner using (true);
create policy payment_read on app_private.guest_grants for select to wb_payment_owner using (true);
create policy payment_lock_only on app_private.guest_grants for update to wb_payment_owner using (true) with check (false);
create policy payment_read on app_private.worker_day_slots for select to wb_payment_owner using (true);
-- Only held -> reserved (allocation).
create policy payment_reserve on app_private.worker_day_slots for update to wb_payment_owner
  using (true) with check (kind = 'reserved' and booking_id is not null and hold_expires_at is null);
create policy payment_read on app_private.bookings for select to wb_payment_owner using (true);
-- Only pending_payment -> confirmed (allocation).
create policy payment_confirm on app_private.bookings for update to wb_payment_owner
  using (true) with check (status = 'confirmed' and confirmed_at is not null);
create policy payment_read on app_private.payment_attempts for select to wb_payment_owner using (true);
create policy payment_insert on app_private.payment_attempts for insert to wb_payment_owner
  with check (status = 'initiated' and environment = 'sandbox');
create policy payment_update on app_private.payment_attempts for update to wb_payment_owner
  using (true) with check (environment = 'sandbox');
create policy payment_read on app_private.payment_events for select to wb_payment_owner using (true);
create policy payment_insert on app_private.payment_events for insert to wb_payment_owner with check (true);
create policy payment_read on app_private.payment_allocations for select to wb_payment_owner using (true);
create policy payment_insert on app_private.payment_allocations for insert to wb_payment_owner with check (true);
create policy payment_read on app_private.payment_refunds for select to wb_payment_owner using (true);
create policy payment_insert on app_private.payment_refunds for insert to wb_payment_owner with check (status = 'requested');
create policy payment_read on app_private.reconciliation_cases for select to wb_payment_owner using (true);
create policy payment_insert on app_private.reconciliation_cases for insert to wb_payment_owner with check (status = 'open');
create policy payment_resolve on app_private.reconciliation_cases for update to wb_payment_owner
  using (true) with check (status = 'resolved' and resolved_by is not null and resolution_code is not null);
create policy payment_audit on app_private.audit_events for insert to wb_payment_owner
  with check (action like 'payment.%' or action like 'reconciliation.%');

grant execute on function app_private.lock_slot(uuid, date) to wb_payment_owner;

-- Who may act on a booking's payment: its customer (verified sub) or its guest
-- (live booking-scoped grant for exactly this booking). Locks the grant row.
create function app_private.payment_owner_check(p_booking uuid, p_auth_user_id uuid, p_grant_digest text)
returns table (actor_kind app_private.actor_kind, account_id uuid, guest_id uuid)
language plpgsql
volatile
set search_path = ''
as $$
declare
  b record;
  v_account uuid;
  g record;
begin
  select bk.customer_id, bk.guest_id into b from app_private.bookings bk where bk.id = p_booking;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p_auth_user_id is not null then
    select a.id into v_account from app_private.accounts a
      where a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active' for share;
    if v_account is null or v_account is distinct from b.customer_id then
      raise exception 'not found' using errcode = 'P0002';  -- generic 404 for others' bookings
    end if;
    return query select 'account'::app_private.actor_kind, v_account, null::uuid;
    return;
  end if;
  select gg.guest_id into g from app_private.guest_grants gg
    join app_private.guest_principals gp on gp.id = gg.guest_id and gp.revoked_at is null
    where gg.token_digest = p_grant_digest and gg.scope = 'booking' and gg.booking_id = p_booking
      and gg.revoked_at is null and gg.expires_at > pg_catalog.now()
    for share of gg;
  if not found or g.guest_id is distinct from b.guest_id then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  return query select 'guest'::app_private.actor_kind, null::uuid, g.guest_id;
end;
$$;

create function app_private.capture_status(p_booking uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce((
    select pa.status::text from app_private.payment_attempts pa
    where pa.booking_id = p_booking
    order by (pa.status = 'validated') desc, pa.created_at desc, pa.id
    limit 1), 'none')
$$;

-- API-19 step 1: create (or return) the single unresolved attempt for a payable booking.
-- The server then creates the provider session outside the transaction.
create function app_api.payment_start(p_booking uuid, p_auth_user_id uuid, p_grant_digest text, p_provider text,
                                      p_merchant_tran_id text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  o record;
  b record;
  a record;
  v_kind app_private.slot_kind;
begin
  if p_provider not in ('fake', 'sslcommerz') or p_merchant_tran_id !~ '^[A-Za-z0-9]{16,30}$' then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select * into o from app_private.payment_owner_check(p_booking, p_auth_user_id, p_grant_digest);
  select bk.worker_id, bk.event_date into b from app_private.bookings bk where bk.id = p_booking;
  perform 1 from app_private.worker_profiles w where w.id = b.worker_id for share;
  v_kind := app_private.lock_slot(b.worker_id, b.event_date);  -- expires a stale own hold too
  select bk.status, bk.advance_minor, bk.currency into b from app_private.bookings bk where bk.id = p_booking for update;

  -- An unresolved attempt is returned as-is: no blind second initiation.
  select pa.id, pa.status, pa.merchant_tran_id, pa.session_ciphertext, pa.session_expires_at, pa.initiation_lease_until
    into a from app_private.payment_attempts pa
    where pa.booking_id = p_booking and pa.status in ('initiated', 'pending') for update;
  if found then
    return pg_catalog.jsonb_build_object('attemptId', a.id, 'status', a.status, 'created', false,
      'merchantTranId', a.merchant_tran_id, 'sessionCiphertext',
      case when a.session_expires_at > pg_catalog.now() then a.session_ciphertext end);
  end if;

  if b.status <> 'pending_payment' or v_kind <> 'held'
     or not exists (select 1 from app_private.worker_day_slots s join app_private.bookings bk on bk.id = s.booking_id
                    where s.booking_id = p_booking and s.kind = 'held' and s.hold_expires_at > pg_catalog.now())
     or exists (select 1 from app_private.payment_allocations pa where pa.booking_id = p_booking)
     or exists (select 1 from app_private.reconciliation_cases c where c.booking_id = p_booking and c.status = 'open')
     or exists (select 1 from app_private.payment_attempts pa where pa.booking_id = p_booking and pa.status = 'validated') then
    raise exception 'booking not payable' using errcode = 'WB424';
  end if;

  insert into app_private.payment_attempts (booking_id, provider, environment, merchant_tran_id, expected_minor, currency,
      initiation_lease_until, next_check_at)
    values (p_booking, p_provider, 'sandbox', p_merchant_tran_id, b.advance_minor, b.currency,
      pg_catalog.now() + interval '60 seconds', pg_catalog.now() + interval '1 minute')
    returning id into a;
  insert into app_private.audit_events (actor_kind, account_id, guest_id, action, target_type, target_id, reason_code,
      correlation_id, redacted_meta)
    values (o.actor_kind, o.account_id, o.guest_id, 'payment.initiate', 'payment_attempt', a.id, p_provider,
      pg_catalog.gen_random_uuid(), pg_catalog.jsonb_build_object('bookingId', p_booking));
  return pg_catalog.jsonb_build_object('attemptId', a.id, 'status', 'initiated', 'created', true,
    'merchantTranId', p_merchant_tran_id, 'expectedMinor', b.advance_minor::text, 'sessionCiphertext', null);
end;
$$;

-- API-19 step 2 (payment pool): store the encrypted provider session; the attempt is now pending.
create function app_api.payment_session_set(p_attempt uuid, p_session_ciphertext text, p_key_version integer,
                                            p_expires_at timestamptz)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update app_private.payment_attempts
    set status = 'pending', session_ciphertext = p_session_ciphertext, key_version = p_key_version,
        session_expires_at = p_expires_at, initiation_lease_until = null
  where id = p_attempt and status = 'initiated';
$$;

-- Ambiguous initiation: keep the attempt unresolved and poll it (never assume failure).
create function app_api.payment_initiation_unknown(p_attempt uuid, p_error_code text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update app_private.payment_attempts
    set last_error_code = pg_catalog.left(p_error_code, 64), initiation_lease_until = null,
        next_check_at = pg_catalog.now() + interval '1 minute'
  where id = p_attempt and status = 'initiated';
$$;

create function app_private.open_case(p_booking uuid, p_attempt uuid, p_reason text)
returns void
language sql
volatile
set search_path = ''
as $$
  insert into app_private.reconciliation_cases (booking_id, attempt_id, reason_code)
    values (p_booking, p_attempt, p_reason)
    on conflict (booking_id, attempt_id, reason_code) where status = 'open' do nothing;
$$;

-- Independently validated provider evidence (never the inbound form itself).
-- p_status: 'captured' | 'failed' | 'cancelled' | 'unavailable'. Idempotent per evidence key.
create function app_api.payment_apply_evidence(
  p_provider text,
  p_merchant_tran_id text,
  p_source text,
  p_status text,
  p_validation_id text,
  p_bank_tran_id text,
  p_amount_minor bigint,
  p_currency text,
  p_risk_level integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a record;
  b record;
  v_key text;
  v_event uuid;
  v_outcome text;
  v_kind app_private.slot_kind;
  v_slot_ok boolean;
  v_worker_ok boolean;
begin
  if p_status not in ('captured', 'failed', 'cancelled', 'unavailable')
     or p_source not in ('ipn', 'return', 'poll', 'operator') then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select pa.id, pa.booking_id into a from app_private.payment_attempts pa
    where pa.provider = p_provider and pa.environment = 'sandbox' and pa.merchant_tran_id = p_merchant_tran_id;
  if not found then
    return pg_catalog.jsonb_build_object('outcome', 'unknown_transaction');  -- never creates a booking
  end if;

  select bk.worker_id, bk.event_date into b from app_private.bookings bk where bk.id = a.booking_id;
  perform 1 from app_private.accounts ac join app_private.worker_profiles w on w.account_id = ac.id
    where w.id = b.worker_id for share of ac;
  perform 1 from app_private.worker_profiles w where w.id = b.worker_id for share;
  v_kind := app_private.lock_slot(b.worker_id, b.event_date);
  select bk.id, bk.status, bk.advance_minor, bk.currency, bk.worker_id, bk.event_date into b
    from app_private.bookings bk where bk.id = a.booking_id for update;
  select pa.id, pa.booking_id, pa.status, pa.expected_minor, pa.currency, pa.provider_validation_id into a
    from app_private.payment_attempts pa where pa.id = a.id for update;

  -- Deterministic evidence key: provider/env/transaction + validated status and ids.
  v_key := pg_catalog.encode(extensions.digest(pg_catalog.concat_ws('|', p_provider, 'sandbox', p_merchant_tran_id, p_status,
             p_validation_id, p_bank_tran_id, p_amount_minor, p_currency, p_risk_level), 'sha256'), 'hex');
  if exists (select 1 from app_private.payment_events e where e.attempt_id = a.id and e.event_key = v_key) then
    return pg_catalog.jsonb_build_object('outcome', 'duplicate');
  end if;

  if p_status = 'unavailable' then
    v_outcome := 'validation_unavailable';
    update app_private.payment_attempts set next_check_at = pg_catalog.now() + interval '5 minutes',
      last_error_code = 'validation_unavailable' where id = a.id and status in ('initiated', 'pending');
  elsif p_status in ('failed', 'cancelled') then
    if a.status in ('initiated', 'pending') then
      update app_private.payment_attempts set status = 'failed', next_check_at = null, session_ciphertext = null,
        key_version = null where id = a.id;
      v_outcome := 'failed';
    else
      v_outcome := 'ignored_' || a.status;  -- never downgrades a validated attempt
    end if;
  else
    -- Verified capture.
    if p_validation_id is null or p_amount_minor is null or p_currency is null then
      raise exception 'invalid evidence' using errcode = '22023';
    end if;
    if a.status = 'validated' then
      if a.provider_validation_id = p_validation_id then
        v_outcome := 'replay';
      else
        perform app_private.open_case(a.booking_id, a.id, 'extra_capture');
        v_outcome := 'extra_capture';
      end if;
    elsif exists (select 1 from app_private.payment_attempts x where x.provider = p_provider and x.environment = 'sandbox'
                  and x.id <> a.id and (x.provider_validation_id = p_validation_id
                                        or (p_bank_tran_id is not null and x.bank_transaction_id = p_bank_tran_id))) then
      -- Provider id already attached elsewhere: keep evidence, never reassign ids.
      update app_private.payment_attempts set observed_minor = p_amount_minor, observed_currency = p_currency,
        next_check_at = null where id = a.id;
      perform app_private.open_case(a.booking_id, a.id, 'provider_id_conflict');
      v_outcome := 'provider_id_conflict';
    else
      update app_private.payment_attempts
        set status = 'validated', provider_validation_id = p_validation_id, bank_transaction_id = p_bank_tran_id,
            observed_minor = p_amount_minor, observed_currency = p_currency, captured_minor = p_amount_minor,
            captured_currency = p_currency, risk_level = p_risk_level, verified_at = pg_catalog.now(),
            next_check_at = null, session_ciphertext = null, key_version = null
        where id = a.id;
      v_slot_ok := exists (select 1 from app_private.worker_day_slots s
        where s.worker_id = b.worker_id and s.event_date = b.event_date and s.booking_id = b.id
          and s.kind = 'held' and s.hold_expires_at > pg_catalog.statement_timestamp());
      v_worker_ok := exists (select 1 from app_private.worker_profiles w join app_private.accounts ac on ac.id = w.account_id
        where w.id = b.worker_id and w.status = 'approved' and ac.status = 'active');
      if p_currency <> b.currency then
        perform app_private.open_case(a.booking_id, a.id, 'currency_mismatch');
        v_outcome := 'currency_mismatch';
      elsif p_amount_minor <> a.expected_minor or p_amount_minor <> b.advance_minor then
        perform app_private.open_case(a.booking_id, a.id, 'amount_mismatch');
        v_outcome := 'amount_mismatch';
      elsif coalesce(p_risk_level, 0) > 0 then
        perform app_private.open_case(a.booking_id, a.id, 'high_risk');
        v_outcome := 'high_risk';
      elsif exists (select 1 from app_private.payment_allocations pa where pa.booking_id = b.id) then
        perform app_private.open_case(a.booking_id, a.id, 'extra_capture');
        v_outcome := 'extra_capture';
      elsif b.status <> 'pending_payment' or not v_slot_ok then
        perform app_private.open_case(a.booking_id, a.id, 'late_capture');
        v_outcome := 'late_capture';
      elsif not v_worker_ok then
        perform app_private.open_case(a.booking_id, a.id, 'worker_unavailable');
        v_outcome := 'worker_unavailable';
      elsif exists (select 1 from app_private.reconciliation_cases c where c.booking_id = b.id and c.status = 'open') then
        v_outcome := 'blocked_by_case';
      else
        insert into app_private.payment_allocations (booking_id, attempt_id, allocated_minor)
          values (b.id, a.id, p_amount_minor);
        update app_private.bookings set status = 'confirmed', confirmed_at = pg_catalog.now() where id = b.id;
        update app_private.worker_day_slots set kind = 'reserved', hold_expires_at = null
          where worker_id = b.worker_id and event_date = b.event_date and booking_id = b.id;
        insert into app_private.audit_events (actor_kind, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
          values ('system', 'payment.allocated', 'booking', b.id, p_source, pg_catalog.gen_random_uuid(),
                  pg_catalog.jsonb_build_object('attemptId', a.id));
        v_outcome := 'allocated';
      end if;
    end if;
  end if;

  insert into app_private.payment_events (attempt_id, event_key, source, kind, redacted_evidence, outcome)
    values (a.id, v_key, p_source::app_private.payment_event_source, 'validation:' || p_status,
      pg_catalog.jsonb_build_object('status', p_status, 'amountMinor', p_amount_minor::text, 'currency', p_currency,
                                    'riskLevel', p_risk_level),
      v_outcome)
    returning id into v_event;
  return pg_catalog.jsonb_build_object('outcome', v_outcome, 'eventId', v_event, 'bookingId', a.booking_id);
end;
$$;

-- Polling job (payment pool): leased batch of unresolved attempts that are due.
create function app_api.payment_due_checks(p_limit integer default 20)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  with due as (
    select id from app_private.payment_attempts
    where status in ('initiated', 'pending') and next_check_at <= pg_catalog.now()
      and (initiation_lease_until is null or initiation_lease_until < pg_catalog.now())
    order by next_check_at, id
    limit least(greatest(p_limit, 1), 100)
    for update skip locked
  ), leased as (
    update app_private.payment_attempts pa
      -- Back off: next check in 5 minutes unless evidence resolves it sooner.
      set next_check_at = pg_catalog.now() + interval '5 minutes'
    from due where pa.id = due.id
    returning pa.id, pa.provider, pa.merchant_tran_id
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('attemptId', id, 'provider', provider,
    'merchantTranId', merchant_tran_id)), '[]') from leased
$$;

-- API-20: sanitized summary for the booking owner (no provider ids).
create function app_api.payment_status(p_booking uuid, p_auth_user_id uuid, p_grant_digest text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  b record;
  v_capture text;
  v_allocated boolean;
  v_review boolean;
  v_unresolved boolean;
  v_live boolean;
  v_verified bigint;
  v_refund text;
begin
  perform app_private.payment_owner_check(p_booking, p_auth_user_id, p_grant_digest);
  select bk.status, bk.advance_minor, bk.total_minor into b from app_private.bookings bk where bk.id = p_booking;
  v_capture := app_private.capture_status(p_booking);
  v_allocated := exists (select 1 from app_private.payment_allocations pa where pa.booking_id = p_booking);
  v_review := exists (select 1 from app_private.reconciliation_cases c where c.booking_id = p_booking and c.status = 'open');
  v_unresolved := exists (select 1 from app_private.payment_attempts pa where pa.booking_id = p_booking
                          and pa.status in ('initiated', 'pending'));
  v_live := b.status = 'pending_payment' and exists (select 1 from app_private.worker_day_slots s
              where s.booking_id = p_booking and s.kind = 'held' and s.hold_expires_at > pg_catalog.now());
  select coalesce(pg_catalog.sum(pa.allocated_minor), 0) into v_verified
    from app_private.payment_allocations pa where pa.booking_id = p_booking;
  select case
      when not exists (select 1 from app_private.payment_refunds r join app_private.payment_attempts pa on pa.id = r.attempt_id
                       where pa.booking_id = p_booking) then 'none'
      when exists (select 1 from app_private.payment_refunds r join app_private.payment_attempts pa on pa.id = r.attempt_id
                   where pa.booking_id = p_booking and r.status = 'requested') then 'requested'
      when exists (select 1 from app_private.payment_refunds r join app_private.payment_attempts pa on pa.id = r.attempt_id
                   where pa.booking_id = p_booking and r.status = 'verified') then 'partial'
      else 'failed' end into v_refund;
  return pg_catalog.jsonb_build_object(
    'captureStatus', v_capture,
    'allocationStatus', case when v_allocated then 'allocated' else 'none' end,
    'refundStatus', v_refund,
    'reviewRequired', v_review,
    'verifiedAdvanceMinor', v_verified::text,
    'outstandingMinor', (case when v_allocated then b.total_minor - v_verified else b.advance_minor end)::text,
    'allowedActions', case
      when v_unresolved then '["check_status"]'::jsonb
      when v_live and not v_review and not v_allocated and v_capture in ('none') then '["pay_advance"]'::jsonb
      when v_live and not v_review and not v_allocated and v_capture in ('failed', 'expired') then '["retry_payment"]'::jsonb
      else '[]'::jsonb end,
    'attempts', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', pa.id, 'status', pa.status,
        'createdAt', pa.created_at, 'verifiedAt', pa.verified_at) order by pa.created_at, pa.id)
      from app_private.payment_attempts pa where pa.booking_id = p_booking), '[]'::jsonb));
end;
$$;

-- Admin (AAL2 checked by the server; live admin role re-checked here).
create function app_private.payment_admin(p_auth_user_id uuid)
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select a.id into v_id from app_private.accounts a
    where a.auth_user_id = p_auth_user_id and a.role = 'admin' and a.status = 'active' for share;
  if v_id is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return v_id;
end;
$$;

-- API-54: schedule independent revalidation now. Never sets payment state itself.
create function app_api.payment_admin_recheck(p_auth_user_id uuid, p_attempt uuid, p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app_private.payment_admin(p_auth_user_id);
begin
  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason, ''))) not between 1 and 1000 then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  update app_private.payment_attempts set next_check_at = pg_catalog.now()
    where id = p_attempt and status in ('initiated', 'pending');
  if not found and not exists (select 1 from app_private.payment_attempts where id = p_attempt) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
    values ('account', v_admin, 'payment.recheck', 'payment_attempt', p_attempt, 'admin', pg_catalog.gen_random_uuid(),
            pg_catalog.jsonb_build_object('reasonLength', pg_catalog.char_length(p_reason)));
  return '{"accepted":true}'::jsonb;
end;
$$;

-- API-55: record a refund REQUEST against verified funds; verification only from
-- independent provider evidence (not implemented for the fake adapter).
create function app_api.payment_admin_refund_record(p_auth_user_id uuid, p_attempt uuid, p_provider_ref text,
                                                    p_amount_minor bigint, p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app_private.payment_admin(p_auth_user_id);
  a record;
  v_open bigint;
  v_id uuid;
begin
  if p_amount_minor is null or p_amount_minor <= 0 or pg_catalog.char_length(coalesce(p_provider_ref, '')) not between 1 and 128
     or pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason, ''))) not between 1 and 1000 then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select pa.id, pa.booking_id, pa.status, pa.captured_minor into a from app_private.payment_attempts pa
    where pa.id = p_attempt for update;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if a.status <> 'validated' then
    raise exception 'no verified funds' using errcode = 'WB424';
  end if;
  select coalesce(pg_catalog.sum(coalesce(r.verified_minor, r.requested_minor)), 0) into v_open
    from app_private.payment_refunds r where r.attempt_id = a.id and r.status <> 'failed';
  if v_open + p_amount_minor > a.captured_minor then
    raise exception 'refund exceeds verified funds' using errcode = 'WB424';
  end if;
  insert into app_private.payment_refunds (attempt_id, provider_ref, requested_minor, requested_by)
    values (a.id, p_provider_ref, p_amount_minor, v_admin) returning id into v_id;
  perform app_private.open_case(a.booking_id, a.id, 'refund_review');
  insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
    values ('account', v_admin, 'payment.refund_requested', 'payment_attempt', a.id, 'admin', pg_catalog.gen_random_uuid(),
            pg_catalog.jsonb_build_object('refundId', v_id, 'amountMinor', p_amount_minor::text));
  return pg_catalog.jsonb_build_object('id', v_id, 'status', 'requested', 'requestedMinor', p_amount_minor::text,
                                       'verifiedMinor', null);
end;
$$;

create function app_private.case_detail(p_case uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'caseId', c.id, 'bookingId', c.booking_id, 'reasonCode', c.reason_code, 'status', c.status, 'openedAt', c.opened_at,
    'bookingStatus', b.status, 'captureStatus', app_private.capture_status(c.booking_id),
    'allocationStatus', case when exists (select 1 from app_private.payment_allocations pa where pa.booking_id = c.booking_id)
                        then 'allocated' else 'none' end,
    'refundStatus', case when exists (select 1 from app_private.payment_refunds r where r.attempt_id = c.attempt_id)
                    then 'requested' else 'none' end,
    'attemptId', c.attempt_id,
    'evidence', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('evidenceId', e.id, 'kind', e.kind,
        'recordedAt', e.received_at, 'outcome', e.outcome) order by e.received_at, e.id)
      from app_private.payment_events e where e.attempt_id = c.attempt_id), '[]'::jsonb),
    'allowedActions', case when c.status = 'open' then '["resolve_case"]'::jsonb else '[]'::jsonb end,
    'allowedResolutionCodes', case when c.status <> 'open' then '[]'::jsonb
      when c.reason_code in ('worker_unavailable', 'ambiguous_initiation', 'provider_validation_unavailable', 'high_risk')
        then '["operational_followup_complete", "verified_no_funds"]'::jsonb
      when c.reason_code in ('provider_id_conflict', 'extra_capture') then '["duplicate_evidence", "verified_sandbox_refund"]'::jsonb
      else '["verified_sandbox_refund", "verified_no_funds"]'::jsonb end)
  from app_private.reconciliation_cases c join app_private.bookings b on b.id = c.booking_id
  where c.id = p_case
$$;

-- API-56: resolve only with an allowed code AND matching evidence. Never changes the
-- booking or slot (no resurrection, no forced confirmation).
create function app_api.reconciliation_resolve(p_auth_user_id uuid, p_case uuid, p_resolution text, p_evidence uuid,
                                               p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := app_private.payment_admin(p_auth_user_id);
  c record;
  e record;
  v_allowed jsonb;
  v_captured bigint;
  v_refunded bigint;
begin
  if pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason, ''))) not between 1 and 1000 then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select rc.id, rc.booking_id, rc.attempt_id, rc.reason_code, rc.status into c
    from app_private.reconciliation_cases rc where rc.id = p_case for update;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if c.status <> 'open' then
    raise exception 'case already resolved' using errcode = 'WB424';
  end if;
  v_allowed := app_private.case_detail(p_case) -> 'allowedResolutionCodes';
  if not v_allowed ? p_resolution then
    raise exception 'resolution not allowed' using errcode = 'WB424';
  end if;
  select ev.id, ev.outcome, ev.kind into e from app_private.payment_events ev
    where ev.id = p_evidence and ev.attempt_id = c.attempt_id;
  if not found then
    raise exception 'evidence does not belong to this case' using errcode = 'WB424';
  end if;
  if p_resolution = 'verified_no_funds' and (e.outcome <> 'failed'
       or exists (select 1 from app_private.payment_attempts pa where pa.id = c.attempt_id and pa.status = 'validated')) then
    raise exception 'no-funds evidence required' using errcode = 'WB424';
  end if;
  if p_resolution = 'verified_sandbox_refund' then
    select pa.captured_minor into v_captured from app_private.payment_attempts pa where pa.id = c.attempt_id;
    select coalesce(pg_catalog.sum(r.verified_minor), 0) into v_refunded from app_private.payment_refunds r
      where r.attempt_id = c.attempt_id and r.status = 'verified';
    if v_captured is null or v_refunded < v_captured then
      raise exception 'verified refund required' using errcode = 'WB424';
    end if;
  end if;
  update app_private.reconciliation_cases
    set status = 'resolved', resolved_at = pg_catalog.now(), resolved_by = v_admin, resolution_code = p_resolution,
        note_redacted = pg_catalog.left(pg_catalog.btrim(p_reason), 2000)
    where id = c.id;
  insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
    values ('account', v_admin, 'reconciliation.resolve', 'reconciliation_case', c.id, p_resolution,
            pg_catalog.gen_random_uuid(), pg_catalog.jsonb_build_object('evidenceId', p_evidence));
  return app_private.case_detail(c.id);
end;
$$;

-- Ownership and execution.
grant create on schema app_private, app_api to wb_payment_owner;
do $$
declare
  f text;
begin
  foreach f in array array[
    'app_private.payment_owner_check(uuid, uuid, text)', 'app_private.capture_status(uuid)',
    'app_private.open_case(uuid, uuid, text)', 'app_private.payment_admin(uuid)', 'app_private.case_detail(uuid)',
    'app_api.payment_start(uuid, uuid, text, text, text)',
    'app_api.payment_session_set(uuid, text, integer, timestamptz)', 'app_api.payment_initiation_unknown(uuid, text)',
    'app_api.payment_apply_evidence(text, text, text, text, text, text, bigint, text, integer)',
    'app_api.payment_due_checks(integer)', 'app_api.payment_status(uuid, uuid, text)',
    'app_api.payment_admin_recheck(uuid, uuid, text)',
    'app_api.payment_admin_refund_record(uuid, uuid, text, bigint, text)',
    'app_api.reconciliation_resolve(uuid, uuid, text, uuid, text)'] loop
    execute format('alter function %s owner to wb_payment_owner', f);
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end
$$;
revoke create on schema app_private, app_api from wb_payment_owner;
grant usage on schema extensions to wb_payment_owner;
grant execute on function extensions.digest(text, text) to wb_payment_owner;

-- Customer/guest/admin requests: app_mutate. Provider evidence, sessions and polling: app_payment.
grant execute on function app_api.payment_start(uuid, uuid, text, text, text), app_api.payment_status(uuid, uuid, text),
  app_api.payment_admin_recheck(uuid, uuid, text), app_api.payment_admin_refund_record(uuid, uuid, text, bigint, text),
  app_api.reconciliation_resolve(uuid, uuid, text, uuid, text)
  to app_mutate;
grant execute on function app_api.payment_session_set(uuid, text, integer, timestamptz),
  app_api.payment_initiation_unknown(uuid, text),
  app_api.payment_apply_evidence(text, text, text, text, text, text, bigint, text, integer),
  app_api.payment_due_checks(integer)
  to app_payment;
