-- B06-05 · Guest verification (docs/data/IDENTITY.md "Guest flow", AMENDMENTS-v0.4 API-11/12/13/66).
-- The server generates codes, tokens and HMACs; the database only ever sees digests,
-- HMACs and ciphertext. Durable rate limits live here so they hold across instances.
-- Guest checkout never touches auth.users.

do $$
declare
  r text;
begin
  foreach r in array array['wb_guest_owner', 'wb_delivery_owner'] loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls', r);
    end if;
  end loop;
end
$$;
grant wb_guest_owner, wb_delivery_owner to postgres;
grant usage on schema app_private, app_api to wb_guest_owner, wb_delivery_owner;

-- Column-level grants only (no table-level privilege for any owner role), RLS still applies.
do $$
declare
  t text;
  cols text;
begin
  foreach t in array array['guest_challenges', 'guest_principals', 'guest_grants'] loop
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns where table_schema = 'app_private' and table_name = t;
    execute format('grant select (%1$s), insert (%1$s), update (%1$s) on app_private.%2$I to wb_guest_owner', cols, t);
  end loop;
end
$$;
grant insert (booking_id, challenge_id, kind, payload_ciphertext, key_version, dedupe_key, expires_at)
  on app_private.notification_outbox to wb_guest_owner;
grant select (id, guest_id, reference) on app_private.bookings to wb_guest_owner;

-- Explicit SELECT/INSERT/UPDATE policies (never DELETE).
do $$
declare
  t text;
begin
  foreach t in array array['guest_challenges', 'guest_principals', 'guest_grants'] loop
    execute format('create policy guest_read on app_private.%I for select to wb_guest_owner using (true)', t);
    execute format('create policy guest_insert on app_private.%I for insert to wb_guest_owner with check (true)', t);
    execute format('create policy guest_update on app_private.%I for update to wb_guest_owner using (true) with check (true)', t);
  end loop;
end
$$;
create policy guest_outbox on app_private.notification_outbox for insert to wb_guest_owner
  with check (challenge_id is not null and booking_id is null and status = 'queued');
create policy guest_bookings on app_private.bookings for select to wb_guest_owner using (guest_id is not null);

grant select (id, challenge_id, kind, payload_ciphertext, key_version, status, attempts, next_attempt_at,
               lease_until, expires_at),
      update (status, attempts, next_attempt_at, lease_until, payload_ciphertext, key_version)
  on app_private.notification_outbox to wb_delivery_owner;
create policy delivery_rw on app_private.notification_outbox for select to wb_delivery_owner using (true);
create policy delivery_update on app_private.notification_outbox for update to wb_delivery_owner
  using (true) with check (true);
-- The worker reads the encrypted destination and records delivery state on the challenge.
grant select (id, contact_ciphertext, delivery_status), update (delivery_status)
  on app_private.guest_challenges to wb_delivery_owner;
create policy delivery_challenges on app_private.guest_challenges for select to wb_delivery_owner using (true);
create policy delivery_challenges_update on app_private.guest_challenges for update to wb_delivery_owner
  using (true) with check (true);

-- Proposed limits (IDENTITY.md): 10 min TTL, 60 s resend, 5 sends/hour per destination,
-- 5 failed attempts per 10 min per destination scope, 30 starts/hour per IP.
create function app_api.guest_start_challenge(
  p_challenge_id uuid,
  p_purpose text,
  p_destination_hmac text,
  p_rate_scope_digest text,
  p_contact_ciphertext text,
  p_key_version integer,
  p_code_hmac text,
  p_pre_session_digest text,
  p_ip_hmac text,
  p_payload_ciphertext text,
  p_reference text default null,
  p_grant_digest text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.now();
  v_last timestamptz;
  v_wait integer;
  v_guest uuid;
  v_booking uuid;
  v_destination text := p_destination_hmac;
  v_scope text := p_rate_scope_digest;
  v_decoy boolean := false;
  v_contact text := p_contact_ciphertext;
  v_purpose app_private.guest_purpose;
begin
  if p_purpose not in ('checkout', 'track', 'step_up') or p_challenge_id is null or p_code_hmac is null
     or p_pre_session_digest is null or p_ip_hmac is null or p_key_version is null then
    raise exception 'invalid challenge request' using errcode = '22023';
  end if;
  v_purpose := p_purpose::app_private.guest_purpose;

  if v_purpose = 'step_up' then
    -- Step-up derives booking and destination from the live booking grant only.
    select g.guest_id, g.booking_id, gp.contact_lookup_hmac, gp.contact_ciphertext
      into v_guest, v_booking, v_destination, v_contact
    from app_private.guest_grants g
    join app_private.guest_principals gp on gp.id = g.guest_id
    where g.token_digest = p_grant_digest and g.scope = 'booking'
      and g.revoked_at is null and g.expires_at > v_now and gp.revoked_at is null;
    if not found then
      raise exception 'guest proof required' using errcode = '28000';
    end if;
    v_scope := pg_catalog.md5('step_up|' || v_booking::text);
  elsif v_destination is null or v_scope is null or v_contact is null then
    raise exception 'invalid challenge request' using errcode = '22023';
  end if;

  -- Serialize per scope and per IP (sorted, so no lock-order inversion).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(least('s:' || v_scope, 'i:' || p_ip_hmac)));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(greatest('s:' || v_scope, 'i:' || p_ip_hmac)));

  -- Cooldown between sends in the same scope.
  select pg_catalog.max(created_at) into v_last
  from app_private.guest_challenges where rate_scope_digest = v_scope;
  if v_last is not null and v_last > v_now - interval '60 seconds' then
    v_wait := greatest(1, pg_catalog.ceil(extract(epoch from (v_last + interval '60 seconds' - v_now)))::integer);
    return pg_catalog.jsonb_build_object('rateLimited', true, 'retryAfter', v_wait);
  end if;
  -- Hourly budgets (decoys count too, so real and decoy behave the same).
  if (select pg_catalog.count(*) from app_private.guest_challenges
      where rate_scope_digest = v_scope and created_at > v_now - interval '1 hour') >= 5
     or (select pg_catalog.count(*) from app_private.guest_challenges
         where ip_hmac = p_ip_hmac and created_at > v_now - interval '1 hour') >= 30 then
    return pg_catalog.jsonb_build_object('rateLimited', true, 'retryAfter', 3600);
  end if;
  -- Active failure lock in this scope persists until the 10-minute window passes.
  if exists (select 1 from app_private.guest_challenges
             where rate_scope_digest = v_scope and status = 'locked' and created_at > v_now - interval '10 minutes') then
    return pg_catalog.jsonb_build_object('rateLimited', true, 'retryAfter', 600);
  end if;

  if v_purpose = 'track' then
    -- Only the booking's own verified destination can receive a tracking code.
    select b.id, b.guest_id into v_booking, v_guest
    from app_private.bookings b
    join app_private.guest_principals gp on gp.id = b.guest_id
    where b.reference = p_reference and gp.contact_lookup_hmac = v_destination and gp.revoked_at is null;
    v_decoy := not found;
    if v_decoy then
      v_booking := null;
      v_guest := null;
    end if;
  end if;

  -- A resend invalidates earlier pending challenges in the same scope.
  update app_private.guest_challenges set status = 'expired'
  where rate_scope_digest = v_scope and status = 'pending';

  insert into app_private.guest_challenges (
    id, purpose, guest_id, booking_id, contact_ciphertext, destination_hmac, code_hmac, pre_session_digest,
    ip_hmac, rate_scope_digest, key_version, expires_at, status, delivery_status)
  values (
    p_challenge_id, v_purpose, v_guest, v_booking,
    case when v_decoy then null else v_contact end,
    v_destination, p_code_hmac, p_pre_session_digest, p_ip_hmac, v_scope, p_key_version,
    v_now + interval '10 minutes', 'pending',
    -- Decoys are never delivered.
    case when v_decoy then 'failed' else 'queued' end::app_private.delivery_status);

  if not v_decoy then
    if p_payload_ciphertext is null then
      raise exception 'delivery payload required' using errcode = '22023';
    end if;
    insert into app_private.notification_outbox (challenge_id, kind, payload_ciphertext, key_version, dedupe_key, expires_at)
    values (p_challenge_id, 'guest_otp', p_payload_ciphertext, p_key_version, 'otp:' || p_challenge_id::text,
            v_now + interval '10 minutes');
  end if;

  return pg_catalog.jsonb_build_object(
    'challengeId', p_challenge_id, 'expiresIn', 600, 'resendAfterSeconds', 60, 'codeLength', 8);
end;
$$;

-- API-12. Failures are returned (not raised) so attempt counters always commit.
create function app_api.guest_verify_challenge(
  p_challenge_id uuid,
  p_code_hmac text,
  p_pre_session_digest text,
  p_new_grant_digest text,
  p_current_grant_digest text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.now();
  c app_private.guest_challenges%rowtype;
  v_recent_failures integer;
  v_guest uuid;
  v_expires timestamptz;
  v_grant uuid;
begin
  select * into c from app_private.guest_challenges where id = p_challenge_id for update;
  if not found or c.status <> 'pending' or c.expires_at <= v_now or c.guest_id is null and c.purpose <> 'checkout' then
    -- Unknown, consumed, locked, expired or decoy: same generic failure.
    return pg_catalog.jsonb_build_object('ok', false);
  end if;

  if c.pre_session_digest is distinct from p_pre_session_digest or c.code_hmac is distinct from p_code_hmac then
    update app_private.guest_challenges
      set attempt_count = attempt_count + 1,
          failed_attempt_times = (failed_attempt_times || v_now)[greatest(1, pg_catalog.cardinality(failed_attempt_times) - 3):]
      where id = c.id;
    -- Rolling window across prior challenges in the same scope.
    select pg_catalog.count(*) into v_recent_failures
    from app_private.guest_challenges g, pg_catalog.unnest(g.failed_attempt_times) t
    where g.rate_scope_digest = c.rate_scope_digest and t > v_now - interval '10 minutes';
    if v_recent_failures >= 5 or c.attempt_count + 1 >= 5 then
      update app_private.guest_challenges set status = 'locked' where id = c.id;
    end if;
    return pg_catalog.jsonb_build_object('ok', false);
  end if;

  update app_private.guest_challenges set status = 'consumed', consumed_at = v_now where id = c.id;

  if c.purpose = 'checkout' then
    insert into app_private.guest_principals (contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
      values (c.contact_ciphertext, c.destination_hmac, v_now, c.key_version)
      returning id into v_guest;
    v_expires := v_now + interval '30 minutes';
    insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
      values (v_guest, 'checkout', p_new_grant_digest, v_expires, v_now);
    return pg_catalog.jsonb_build_object('ok', true, 'scope', 'checkout', 'expiresAt', v_expires);
  elsif c.purpose = 'track' then
    -- Fresh booking-specific grant; superseded grants for this booking are revoked.
    update app_private.guest_grants set revoked_at = v_now
      where booking_id = c.booking_id and revoked_at is null;
    v_expires := v_now + interval '60 minutes';
    insert into app_private.guest_grants (guest_id, booking_id, scope, token_digest, expires_at, verified_at)
      values (c.guest_id, c.booking_id, 'booking', p_new_grant_digest, v_expires, v_now);
    return pg_catalog.jsonb_build_object('ok', true, 'scope', 'booking', 'expiresAt', v_expires, 'bookingId', c.booking_id);
  else
    -- step_up: refresh step-up time on the caller's own grant for the same booking only.
    update app_private.guest_grants set step_up_at = v_now
      where token_digest = p_current_grant_digest and booking_id = c.booking_id and guest_id = c.guest_id
        and revoked_at is null and expires_at > v_now
      returning id, expires_at into v_grant, v_expires;
    if v_grant is null then
      return pg_catalog.jsonb_build_object('ok', false);
    end if;
    return pg_catalog.jsonb_build_object('ok', true, 'scope', 'booking', 'expiresAt', v_expires,
                                         'bookingId', c.booking_id, 'stepUp', true);
  end if;
end;
$$;

-- API-66: own grant only; no other booking lookup. Read-only.
create function app_api.guest_session(p_grant_digest text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  g record;
begin
  select gg.scope, gg.expires_at, gg.booking_id into g
  from app_private.guest_grants gg
  join app_private.guest_principals gp on gp.id = gg.guest_id
  where gg.token_digest = p_grant_digest
    and gg.revoked_at is null and gg.expires_at > pg_catalog.now() and gp.revoked_at is null;
  if not found then
    return null;
  end if;
  return case when g.scope = 'checkout'
    then pg_catalog.jsonb_build_object('scope', 'checkout', 'expiresAt', g.expires_at)
    else pg_catalog.jsonb_build_object('scope', 'booking', 'expiresAt', g.expires_at, 'bookingId', g.booking_id) end;
end;
$$;

-- API-13
create function app_api.guest_logout(p_grant_digest text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update app_private.guest_grants set revoked_at = pg_catalog.now()
  where token_digest = p_grant_digest and revoked_at is null;
$$;

-- Delivery worker: lease due OTP messages, then mark sent/failed and wipe payloads.
create function app_api.outbox_claim(p_limit integer default 10)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  with due as (
    select id from app_private.notification_outbox
    where status in ('queued', 'failed') and next_attempt_at <= pg_catalog.now()
      and (expires_at is null or expires_at > pg_catalog.now())
      and (lease_until is null or lease_until < pg_catalog.now()) and attempts < 5
    order by next_attempt_at, id
    limit least(greatest(p_limit, 1), 50)
    for update skip locked
  ), leased as (
    update app_private.notification_outbox o
      set status = 'sending', lease_until = pg_catalog.now() + interval '60 seconds', attempts = attempts + 1
    from due where o.id = due.id
    returning o.id, o.kind, o.payload_ciphertext, o.key_version, o.challenge_id
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'id', l.id, 'kind', l.kind, 'payloadCiphertext', l.payload_ciphertext, 'keyVersion', l.key_version,
    'contactCiphertext', c.contact_ciphertext)), '[]')
  from leased l
  left join app_private.guest_challenges c on c.id = l.challenge_id;
$$;

create function app_api.outbox_complete(p_id uuid, p_sent boolean)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update app_private.guest_challenges c
    set delivery_status = case when p_sent then 'sent' else 'failed' end::app_private.delivery_status
  from app_private.notification_outbox o
  where o.id = p_id and o.status = 'sending' and c.id = o.challenge_id;
  update app_private.notification_outbox
    set status = case when p_sent then 'sent' else 'failed' end::app_private.outbox_status,
        lease_until = null,
        next_attempt_at = pg_catalog.now() + interval '30 seconds',
        -- Purge OTP payload once delivered (IDENTITY.md).
        payload_ciphertext = case when p_sent then null else payload_ciphertext end,
        key_version = case when p_sent then null else key_version end
  where id = p_id and status = 'sending';
$$;

-- Ownership and execution.
grant create on schema app_api to wb_guest_owner, wb_delivery_owner;
alter function app_api.guest_start_challenge(uuid, text, text, text, text, integer, text, text, text, text, text, text)
  owner to wb_guest_owner;
alter function app_api.guest_verify_challenge(uuid, text, text, text, text) owner to wb_guest_owner;
alter function app_api.guest_session(text) owner to wb_guest_owner;
alter function app_api.guest_logout(text) owner to wb_guest_owner;
alter function app_api.outbox_claim(integer) owner to wb_delivery_owner;
alter function app_api.outbox_complete(uuid, boolean) owner to wb_delivery_owner;
revoke create on schema app_api from wb_guest_owner, wb_delivery_owner;

revoke all on function
  app_api.guest_start_challenge(uuid, text, text, text, text, integer, text, text, text, text, text, text),
  app_api.guest_verify_challenge(uuid, text, text, text, text),
  app_api.guest_session(text), app_api.guest_logout(text),
  app_api.outbox_claim(integer), app_api.outbox_complete(uuid, boolean)
  from public, anon, authenticated, service_role;
grant execute on function
  app_api.guest_start_challenge(uuid, text, text, text, text, integer, text, text, text, text, text, text),
  app_api.guest_verify_challenge(uuid, text, text, text, text),
  app_api.guest_logout(text)
  to app_mutate;
grant execute on function app_api.guest_session(text) to app_read;
grant execute on function app_api.outbox_claim(integer), app_api.outbox_complete(uuid, boolean) to app_delivery;
