-- B07-02 · Current policy (API-64), advisory quote (API-14) and checkout reservation
-- (API-15): owner XOR, same city, offer version and policy checks, idempotent replay,
-- one hold per worker/date (INVARIANTS.md "Create booking", PAYMENT.md amounts).
-- Lock order: account rows (sorted) -> guest grant -> idempotency row -> worker profile
-- -> city, category, qualification, offer -> worker_day_slots -> bookings.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'wb_booking_owner') then
    create role wb_booking_owner nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
  end if;
end
$$;
grant wb_booking_owner to postgres;
grant usage on schema app_private, app_api to wb_booking_owner;

-- Eligibility reads, plus lock-only UPDATE (FOR SHARE needs an UPDATE column grant;
-- WITH CHECK (false) policies mean no row can actually change).
grant select (id, auth_user_id, role, status), update (updated_at) on app_private.accounts to wb_booking_owner;
grant select (id, account_id, city_id, status), update (updated_at) on app_private.worker_profiles to wb_booking_owner;
grant select (id, active), update (updated_at) on app_private.cities to wb_booking_owner;
grant select (id, active), update (updated_at) on app_private.service_categories to wb_booking_owner;
grant select (worker_id, category_id, active), update (updated_at) on app_private.worker_categories to wb_booking_owner;
grant select (id, worker_id, category_id, title, description, inclusions, exclusions, duration_text, capacity,
              price_minor, currency, version, active), update (updated_at)
  on app_private.service_offers to wb_booking_owner;
grant select (id, version, content_digest, public_document_path, effective_at, retired_at)
  on app_private.policy_versions to wb_booking_owner;
grant select (worker_id, event_date, kind, booking_id, hold_expires_at), update (kind, booking_id, hold_expires_at)
  on app_private.worker_day_slots to wb_booking_owner;
grant select (id, reference, customer_id, guest_id, worker_id, event_date, status, hold_expires_at,
              total_minor, advance_minor, balance_minor, currency),
      insert (reference, customer_id, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
              guest_count, offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor,
              hold_expires_at)
  on app_private.bookings to wb_booking_owner;
grant insert (booking_id, name_ciphertext, email_ciphertext, phone_ciphertext, address_ciphertext, notes_ciphertext, key_version)
  on app_private.booking_contacts to wb_booking_owner;
grant select (id, contact_lookup_hmac, revoked_at) on app_private.guest_principals to wb_booking_owner;
grant select (id, guest_id, booking_id, scope, token_digest, expires_at, revoked_at),
      update (scope, booking_id, expires_at)
  on app_private.guest_grants to wb_booking_owner;
grant select (id, actor_account_id, guest_id, operation, request_key, request_fingerprint, resource_id, outcome_code, expires_at),
      insert (actor_account_id, guest_id, operation, request_key, request_fingerprint, expires_at),
      update (resource_id, outcome_code)
  on app_private.idempotency_requests to wb_booking_owner;
grant insert (actor_kind, account_id, guest_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
  on app_private.audit_events to wb_booking_owner;

create policy booking_read on app_private.accounts for select to wb_booking_owner using (true);
create policy booking_read on app_private.worker_profiles for select to wb_booking_owner using (true);
create policy booking_read on app_private.cities for select to wb_booking_owner using (true);
create policy booking_read on app_private.service_categories for select to wb_booking_owner using (true);
create policy booking_read on app_private.worker_categories for select to wb_booking_owner using (true);
create policy booking_read on app_private.service_offers for select to wb_booking_owner using (true);
create policy booking_read on app_private.policy_versions for select to wb_booking_owner using (true);
do $$
declare
  t text;
begin
  foreach t in array array['accounts', 'worker_profiles', 'cities', 'service_categories', 'worker_categories', 'service_offers'] loop
    execute format('create policy booking_lock_only on app_private.%I for update to wb_booking_owner using (true) with check (false)', t);
  end loop;
end
$$;
create policy booking_read on app_private.worker_day_slots for select to wb_booking_owner using (true);
-- Only open -> held for the new booking.
create policy booking_hold on app_private.worker_day_slots for update to wb_booking_owner
  using (kind = 'open') with check (kind = 'held' and booking_id is not null and hold_expires_at is not null);
create policy booking_read on app_private.bookings for select to wb_booking_owner using (true);
create policy booking_create on app_private.bookings for insert to wb_booking_owner
  with check (status = 'pending_payment' and confirmed_at is null and cancelled_at is null and completed_at is null);
create policy booking_contact on app_private.booking_contacts for insert to wb_booking_owner with check (true);
create policy booking_read on app_private.guest_principals for select to wb_booking_owner using (true);
create policy booking_read on app_private.guest_grants for select to wb_booking_owner using (true);
-- Only checkout -> booking conversion of a grant. USING stays true because FOR UPDATE
-- row locks also apply the UPDATE policy (a converted grant must still lock for replay).
create policy booking_convert on app_private.guest_grants for update to wb_booking_owner
  using (true) with check (scope = 'booking' and booking_id is not null);
create policy booking_read on app_private.idempotency_requests for select to wb_booking_owner using (true);
create policy booking_insert on app_private.idempotency_requests for insert to wb_booking_owner
  with check (operation = 'booking.create' and resource_id is null);
create policy booking_update on app_private.idempotency_requests for update to wb_booking_owner
  using (operation = 'booking.create') with check (resource_id is not null);
create policy booking_audit on app_private.audit_events for insert to wb_booking_owner
  with check (actor_kind in ('account', 'guest') and action like 'booking.%');

-- lock_slot (B07-01) runs with its owner's rights so checkout reuses the same
-- worker/date lock and stale-hold expiry without new slot policies.
alter function app_private.lock_slot(uuid, date) security definer;
grant execute on function app_private.lock_slot(uuid, date), app_private.dhaka_today() to wb_booking_owner;
grant execute on function app_private.advance_minor(bigint, integer) to wb_booking_owner;

-- Current reviewed policy bundle: effective, not retired, newest first.
create function app_private.current_policy()
returns table (id uuid, version text, content_digest text, public_document_path text)
language sql
stable
set search_path = ''
as $$
  select p.id, p.version, p.content_digest, p.public_document_path
  from app_private.policy_versions p
  where p.effective_at <= pg_catalog.now() and (p.retired_at is null or p.retired_at > pg_catalog.now())
  order by p.effective_at desc, p.id
  limit 1
$$;

-- API-64
create function app_api.policy_current()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'policyId', p.id, 'version', p.version, 'locale', 'en',
    'termsPath', p.public_document_path || '/terms', 'privacyPath', p.public_document_path || '/privacy',
    'cancellationPath', p.public_document_path || '/cancellation', 'contentDigest', p.content_digest, 'demoOnly', true)
  from app_private.current_policy() p
$$;

-- Eligible offer (no locks): active offer, active qualification and category, approved
-- worker with an active worker account, active worker city.
create function app_private.offer_eligibility(p_offer_id uuid)
returns table (offer_id uuid, worker_id uuid, worker_account uuid, city_id uuid, category_id uuid,
               version integer, price_minor bigint, capacity integer)
language sql
stable
set search_path = ''
as $$
  select o.id, w.id, w.account_id, w.city_id, o.category_id, o.version, o.price_minor, o.capacity
  from app_private.service_offers o
  join app_private.worker_profiles w on w.id = o.worker_id and w.status = 'approved'
  join app_private.accounts a on a.id = w.account_id and a.role = 'worker' and a.status = 'active'
  join app_private.cities c on c.id = w.city_id and c.active
  join app_private.service_categories sc on sc.id = o.category_id and sc.active
  join app_private.worker_categories wc on wc.worker_id = o.worker_id and wc.category_id = o.category_id and wc.active
  where o.id = p_offer_id and o.active
$$;

create function app_private.amounts(p_total bigint)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'totalMinor', p_total::text,
    'advanceMinor', app_private.advance_minor(p_total, 3000)::text,
    'balanceMinor', (p_total - app_private.advance_minor(p_total, 3000))::text,
    'currency', 'BDT')
$$;

-- API-14: advisory quote. Does not lock price or date; API-15 recomputes everything.
create function app_api.checkout_quote(p_offer_id uuid, p_event_date date, p_event_city_id uuid, p_guest_count integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e record;
  v_policy uuid;
begin
  if p_offer_id is null or p_event_date is null or p_event_city_id is null
     or (p_guest_count is not null and p_guest_count not between 1 and 100000) then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select * into e from app_private.offer_eligibility(p_offer_id);
  if not found then
    return null;
  end if;
  if p_event_city_id <> e.city_id then
    raise exception 'city unsupported' using errcode = 'WB423';
  end if;
  if p_event_date < app_private.dhaka_today() or p_event_date > app_private.dhaka_today() + 730 then
    raise exception 'invalid date' using errcode = '22023';
  end if;
  select id into v_policy from app_private.current_policy();
  if v_policy is null then
    raise exception 'no current policy' using errcode = 'WB503';
  end if;
  return pg_catalog.jsonb_build_object(
    'offerId', e.offer_id, 'workerId', e.worker_id, 'offerVersion', e.version, 'policyId', v_policy,
    'eventDate', p_event_date, 'eventCityId', e.city_id, 'available', not exists (
      select 1 from app_private.worker_day_slots s
      where s.worker_id = e.worker_id and s.event_date = p_event_date
        and (s.kind in ('blocked', 'reserved') or (s.kind = 'held' and s.hold_expires_at > pg_catalog.now()))),
    'expiresAt', pg_catalog.now() + interval '15 minutes'
  ) || app_private.amounts(e.price_minor);
end;
$$;

create function app_private.booking_result(p_booking uuid, p_replay boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'id', b.id, 'reference', b.reference, 'status', b.status, 'holdExpiresAt', b.hold_expires_at,
    'amounts', pg_catalog.jsonb_build_object('totalMinor', b.total_minor::text, 'advanceMinor', b.advance_minor::text,
                                             'balanceMinor', b.balance_minor::text, 'currency', b.currency),
    'replay', p_replay)
  from app_private.bookings b where b.id = p_booking
$$;

-- API-15. p_mode 'customer' uses p_auth_user_id (verified sub); 'guest' uses the
-- checkout grant digest and the verified destination HMAC of contact.email.
create function app_api.booking_create(
  p_mode text,
  p_auth_user_id uuid,
  p_grant_digest text,
  p_idempotency_key text,
  p_fingerprint text,
  p_offer_id uuid,
  p_offer_version integer,
  p_event_date date,
  p_event_city_id uuid,
  p_event_type text,
  p_guest_count integer,
  p_policy_id uuid,
  p_contact_email_hmac text,
  p_name_ct text,
  p_email_ct text,
  p_phone_ct text,
  p_address_ct text,
  p_notes_ct text,
  p_key_version integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_account uuid;
  v_role app_private.account_role;
  v_status app_private.account_status;
  g record;
  e record;
  idem record;
  o record;
  v_booking uuid;
  v_reference text;
  v_now timestamptz;
  v_hold timestamptz;
  v_total bigint;
  v_advance bigint;
begin
  if p_mode not in ('customer', 'guest') or p_idempotency_key !~ '^[A-Za-z0-9._-]{16,128}$'
     or p_fingerprint is null or p_offer_id is null or p_offer_version is null or p_event_date is null
     or p_event_city_id is null or p_policy_id is null or p_key_version is null
     or pg_catalog.char_length(coalesce(pg_catalog.btrim(p_event_type), '')) not between 1 and 50
     or (p_guest_count is not null and p_guest_count not between 1 and 100000)
     or p_name_ct is null or p_email_ct is null or p_phone_ct is null or p_address_ct is null then
    raise exception 'invalid input' using errcode = '22023';
  end if;

  -- g is read in both modes below; give it a typed empty shape first.
  select null::uuid as id, null::uuid as guest_id, null::app_private.grant_scope as scope, null::uuid as booking_id,
         null::text as contact_lookup_hmac into g;

  -- Target worker (unlocked read; re-verified after locking below).
  select * into e from app_private.offer_eligibility(p_offer_id);
  if not found then
    raise exception 'offer not found' using errcode = 'P0002';
  end if;

  -- 1. Accounts (actor customer + worker), sorted by id.
  if p_mode = 'customer' then
    select a.id into v_account from app_private.accounts a where a.auth_user_id = p_auth_user_id;
    if v_account is null then
      raise exception 'auth required' using errcode = 'WB401';
    end if;
  end if;
  perform 1 from app_private.accounts a where a.id in (v_account, e.worker_account) order by a.id for share;
  if p_mode = 'customer' then
    select a.role, a.status into v_role, v_status from app_private.accounts a where a.id = v_account;
    if v_role <> 'customer' or v_status <> 'active' then
      raise exception 'forbidden' using errcode = '42501';
    end if;
  end if;

  -- 2. Guest grant: live checkout grant of a live principal (or an already converted
  --    grant, which may only replay its own create key).
  if p_mode = 'guest' then
    select gg.id, gg.guest_id, gg.scope, gg.booking_id, gp.contact_lookup_hmac into g
    from app_private.guest_grants gg
    join app_private.guest_principals gp on gp.id = gg.guest_id and gp.revoked_at is null
    where gg.token_digest = p_grant_digest and gg.revoked_at is null and gg.expires_at > pg_catalog.now()
    for update of gg;
    if not found then
      raise exception 'guest proof required' using errcode = 'WB402';
    end if;
  end if;

  -- 3. Idempotency row for (actor, operation, key).
  if p_mode = 'customer' then
    insert into app_private.idempotency_requests (actor_account_id, operation, request_key, request_fingerprint, expires_at)
      values (v_account, 'booking.create', p_idempotency_key, p_fingerprint, pg_catalog.now() + interval '30 days')
      on conflict (actor_account_id, operation, request_key) where actor_account_id is not null do nothing;
    select id, request_fingerprint, resource_id into idem from app_private.idempotency_requests
      where actor_account_id = v_account and operation = 'booking.create' and request_key = p_idempotency_key
      for update;
  else
    insert into app_private.idempotency_requests (guest_id, operation, request_key, request_fingerprint, expires_at)
      values (g.guest_id, 'booking.create', p_idempotency_key, p_fingerprint, pg_catalog.now() + interval '30 days')
      on conflict (guest_id, operation, request_key) where guest_id is not null do nothing;
    select id, request_fingerprint, resource_id into idem from app_private.idempotency_requests
      where guest_id = g.guest_id and operation = 'booking.create' and request_key = p_idempotency_key
      for update;
  end if;
  if idem.resource_id is not null then
    if idem.request_fingerprint is distinct from p_fingerprint then
      raise exception 'idempotency conflict' using errcode = 'WB412';
    end if;
    return app_private.booking_result(idem.resource_id, true);
  end if;
  if p_mode = 'guest' and g.scope <> 'checkout' then
    -- Converted grant: no second booking; a fresh checkout verification is needed.
    raise exception 'guest proof required' using errcode = 'WB402';
  end if;
  if p_mode = 'guest' and g.contact_lookup_hmac is distinct from p_contact_email_hmac then
    -- The booking contact email must be the verified destination.
    raise exception 'guest proof required' using errcode = 'WB402';
  end if;

  -- 4. Worker profile, then eligibility rows, then re-verify everything under lock.
  perform 1 from app_private.worker_profiles w where w.id = e.worker_id for share;
  perform 1 from app_private.cities c where c.id = e.city_id for share;
  perform 1 from app_private.service_categories sc where sc.id = e.category_id for share;
  perform 1 from app_private.worker_categories wc where wc.worker_id = e.worker_id and wc.category_id = e.category_id for share;
  select so.title, so.description, so.inclusions, so.exclusions, so.duration_text, so.capacity, so.category_id
    into o from app_private.service_offers so where so.id = p_offer_id for share;
  select * into e from app_private.offer_eligibility(p_offer_id);
  if not found then
    raise exception 'offer not found' using errcode = 'P0002';
  end if;
  if p_event_city_id <> e.city_id then
    raise exception 'city unsupported' using errcode = 'WB423';
  end if;
  if e.version <> p_offer_version then
    raise exception 'quote changed' using errcode = 'WB410';
  end if;
  if p_policy_id is distinct from (select id from app_private.current_policy()) then
    raise exception 'policy changed' using errcode = 'WB411';
  end if;
  if p_event_date < app_private.dhaka_today() or p_event_date > app_private.dhaka_today() + 730 then
    raise exception 'invalid date' using errcode = '22023';
  end if;

  -- 5. Worker/date slot (stale hold expired inside the same lock).
  if app_private.lock_slot(e.worker_id, p_event_date) <> 'open' then
    raise exception 'date unavailable' using errcode = 'WB409';
  end if;

  -- 6. Booking, contact, hold, grant conversion, idempotency resource, audit.
  v_now := pg_catalog.statement_timestamp();
  v_hold := v_now + interval '15 minutes';
  v_total := e.price_minor;
  v_advance := app_private.advance_minor(v_total, 3000);
  -- Non-secret random reference (a reference alone never authorizes anything).
  v_reference := 'WB-' || pg_catalog.upper(pg_catalog.substr(pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 12));
  insert into app_private.bookings (reference, customer_id, guest_id, worker_id, offer_id, event_city_id, event_date,
      event_type, guest_count, offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor,
      hold_expires_at)
    values (v_reference, v_account, case when p_mode = 'guest' then g.guest_id end, e.worker_id, p_offer_id, e.city_id,
      p_event_date, pg_catalog.btrim(p_event_type), p_guest_count, e.version,
      pg_catalog.jsonb_build_object('title', o.title, 'description', o.description, 'inclusions', o.inclusions,
        'exclusions', o.exclusions, 'durationText', o.duration_text, 'capacity', o.capacity,
        'categoryId', o.category_id, 'priceMinor', v_total::text, 'currency', 'BDT'),
      p_policy_id, v_total, v_advance, v_total - v_advance, v_hold)
    returning id into v_booking;
  insert into app_private.booking_contacts (booking_id, name_ciphertext, email_ciphertext, phone_ciphertext,
      address_ciphertext, notes_ciphertext, key_version)
    values (v_booking, p_name_ct, p_email_ct, p_phone_ct, p_address_ct, p_notes_ct, p_key_version);
  update app_private.worker_day_slots set kind = 'held', booking_id = v_booking, hold_expires_at = v_hold
    where worker_id = e.worker_id and event_date = p_event_date;
  if p_mode = 'guest' then
    update app_private.guest_grants set scope = 'booking', booking_id = v_booking, expires_at = v_now + interval '60 minutes'
      where id = g.id;
  end if;
  update app_private.idempotency_requests set resource_id = v_booking, outcome_code = 'created' where id = idem.id;
  insert into app_private.audit_events (actor_kind, account_id, guest_id, action, target_type, target_id, reason_code,
      correlation_id, redacted_meta)
    values (case when p_mode = 'guest' then 'guest' else 'account' end::app_private.actor_kind,
            v_account, case when p_mode = 'guest' then g.guest_id end, 'booking.create', 'booking', v_booking,
            p_mode, pg_catalog.gen_random_uuid(), pg_catalog.jsonb_build_object('date', p_event_date));
  return app_private.booking_result(v_booking, false);
end;
$$;

-- Ownership and execution.
grant create on schema app_private, app_api to wb_booking_owner;
alter function app_private.current_policy() owner to wb_booking_owner;
alter function app_private.offer_eligibility(uuid) owner to wb_booking_owner;
alter function app_private.amounts(bigint) owner to wb_booking_owner;
alter function app_private.booking_result(uuid, boolean) owner to wb_booking_owner;
alter function app_api.policy_current() owner to wb_booking_owner;
alter function app_api.checkout_quote(uuid, date, uuid, integer) owner to wb_booking_owner;
alter function app_api.booking_create(text, uuid, text, text, text, uuid, integer, date, uuid, text, integer, uuid,
  text, text, text, text, text, text, integer) owner to wb_booking_owner;
revoke create on schema app_private, app_api from wb_booking_owner;

revoke all on function
  app_private.current_policy(), app_private.offer_eligibility(uuid), app_private.amounts(bigint),
  app_private.booking_result(uuid, boolean), app_api.policy_current(), app_api.checkout_quote(uuid, date, uuid, integer),
  app_api.booking_create(text, uuid, text, text, text, uuid, integer, date, uuid, text, integer, uuid,
    text, text, text, text, text, text, integer)
  from public, anon, authenticated, service_role;
grant execute on function app_api.policy_current(), app_api.checkout_quote(uuid, date, uuid, integer) to app_read;
grant execute on function app_api.booking_create(text, uuid, text, text, text, uuid, integer, date, uuid, text, integer, uuid,
  text, text, text, text, text, text, integer) to app_mutate;
