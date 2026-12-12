-- B07-01 · Worker/date calendar: block, unblock, stale-hold expiry (INVARIANTS.md
-- "Block/unblock", lock order; AMENDMENTS-v0.4 API-30/31/32/60/61/68).
-- One durable row per worker/date serializes every writer. Lock order inside each
-- routine: account rows (sorted by id) -> worker profile -> worker_day_slots -> bookings.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'wb_calendar_owner') then
    create role wb_calendar_owner nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
  end if;
end
$$;
grant wb_calendar_owner to postgres;
grant usage on schema app_private, app_api to wb_calendar_owner;

grant select (id, auth_user_id, role, status) on app_private.accounts to wb_calendar_owner;
grant select (id, account_id) on app_private.worker_profiles to wb_calendar_owner;
-- Row locks (FOR SHARE) need UPDATE on one column; the lock-only policies below
-- have WITH CHECK (false), so no account or profile row can actually be changed.
grant update (updated_at) on app_private.accounts, app_private.worker_profiles to wb_calendar_owner;
grant select (worker_id, event_date, kind, booking_id, hold_expires_at),
      insert (worker_id, event_date, kind),
      update (kind, booking_id, hold_expires_at, private_reason)
  on app_private.worker_day_slots to wb_calendar_owner;
grant select (id, status), update (status) on app_private.bookings to wb_calendar_owner;
grant insert (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
  on app_private.audit_events to wb_calendar_owner;

create policy calendar_read on app_private.accounts for select to wb_calendar_owner using (true);
create policy calendar_read on app_private.worker_profiles for select to wb_calendar_owner using (true);
create policy calendar_lock_only on app_private.accounts for update to wb_calendar_owner using (true) with check (false);
create policy calendar_lock_only on app_private.worker_profiles for update to wb_calendar_owner using (true) with check (false);
create policy calendar_read on app_private.worker_day_slots for select to wb_calendar_owner using (true);
create policy calendar_insert on app_private.worker_day_slots for insert to wb_calendar_owner
  with check (kind = 'open');
create policy calendar_update on app_private.worker_day_slots for update to wb_calendar_owner
  using (true) with check (kind in ('open', 'blocked') and booking_id is null and hold_expires_at is null);
create policy calendar_read on app_private.bookings for select to wb_calendar_owner using (true);
-- Only the stale-hold transition: pending_payment -> expired (the row filter sees pending only).
create policy calendar_expire on app_private.bookings for update to wb_calendar_owner
  using (status = 'pending_payment') with check (status = 'expired');
create policy calendar_audit on app_private.audit_events for insert to wb_calendar_owner
  with check (actor_kind in ('account', 'system') and action like 'calendar.%');

-- Local event date "today" (Asia/Dhaka, WB_EVENT_TIMEZONE).
create function app_private.dhaka_today()
returns date
language sql
stable
set search_path = ''
as $$ select (pg_catalog.now() at time zone 'Asia/Dhaka')::date $$;

-- Resolve the acting account and the target worker, then lock both account rows
-- (sorted by id) and the worker profile. Live role/status is checked after locking.
create function app_private.calendar_actor(p_auth_user_id uuid, p_worker_id uuid)
returns table (actor_account uuid, worker_id uuid, as_admin boolean)
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_actor uuid;
  v_role app_private.account_role;
  v_status app_private.account_status;
  v_worker uuid;
  v_worker_account uuid;
begin
  select a.id into v_actor from app_private.accounts a where a.auth_user_id = p_auth_user_id;
  if v_actor is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_worker_id is null then
    select wp.id, wp.account_id into v_worker, v_worker_account
    from app_private.worker_profiles wp where wp.account_id = v_actor;
  else
    select wp.id, wp.account_id into v_worker, v_worker_account
    from app_private.worker_profiles wp where wp.id = p_worker_id;
  end if;

  perform 1 from app_private.accounts a
  where a.id in (v_actor, v_worker_account)
  order by a.id
  for share;
  select a.role, a.status into v_role, v_status from app_private.accounts a where a.id = v_actor;

  if v_status <> 'active' or (p_worker_id is null and v_role <> 'worker')
     or (p_worker_id is not null and v_role <> 'admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_worker is null then
    raise exception 'worker not found' using errcode = 'P0002';
  end if;
  perform 1 from app_private.worker_profiles wp where wp.id = v_worker for share;
  return query select v_actor, v_worker, p_worker_id is not null;
end;
$$;

-- Lock (creating if absent) the slot row. A stale hold is expired here, inside the
-- same lock: slot first, then its booking (never booking then slot). Confirmed or
-- reserved slots are never touched. Returns the slot kind after expiry.
create function app_private.lock_slot(p_worker_id uuid, p_date date)
returns app_private.slot_kind
language plpgsql
volatile
set search_path = ''
as $$
declare
  s record;
begin
  insert into app_private.worker_day_slots (worker_id, event_date, kind)
    values (p_worker_id, p_date, 'open')
    on conflict (worker_id, event_date) do nothing;
  select kind, booking_id, hold_expires_at into s
  from app_private.worker_day_slots
  where worker_id = p_worker_id and event_date = p_date
  for update;
  -- Wall clock read after the lock (statement_timestamp, not transaction start).
  if s.kind = 'held' and s.hold_expires_at <= pg_catalog.statement_timestamp() then
    perform 1 from app_private.bookings b where b.id = s.booking_id for update;
    update app_private.bookings set status = 'expired'
      where id = s.booking_id and status = 'pending_payment';
    update app_private.worker_day_slots set kind = 'open', booking_id = null, hold_expires_at = null
      where worker_id = p_worker_id and event_date = p_date;
    insert into app_private.audit_events (actor_kind, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
      values ('system', 'calendar.hold_expired', 'booking', s.booking_id, 'hold_expired', gen_random_uuid(),
              pg_catalog.jsonb_build_object('date', p_date));
    return 'open';
  end if;
  return s.kind;
end;
$$;

create function app_private.calendar_day(p_kind text, p_date date)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object('date', p_date, 'kind', p_kind, 'allowedActions',
    case p_kind when 'open' then '["block_date"]'::jsonb when 'blocked' then '["unblock_date"]'::jsonb else '[]'::jsonb end)
$$;

-- API-30 (own, p_worker_id null) / API-68 (admin). Kinds only: no booking, contact or reason.
create function app_api.calendar_read(p_auth_user_id uuid, p_worker_id uuid, p_from date, p_to date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_worker uuid;
  v_today date := app_private.dhaka_today();
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from >= 90 then
    raise exception 'invalid date range' using errcode = '22023';
  end if;
  select c.worker_id into v_worker from app_private.calendar_actor(p_auth_user_id, p_worker_id) c;
  return pg_catalog.jsonb_build_object('workerId', v_worker, 'dates', (
    select pg_catalog.jsonb_agg(app_private.calendar_day(
      case
        when d::date < v_today then 'past'
        -- Stale holds are advisory-free here; writers re-check under the slot lock.
        when s.kind = 'held' and s.hold_expires_at <= pg_catalog.now() then 'open'
        else coalesce(s.kind::text, 'open')
      end, d::date) order by d)
    from pg_catalog.generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
    left join app_private.worker_day_slots s on s.worker_id = v_worker and s.event_date = d::date
  ));
end;
$$;

-- API-31 (own) / API-60 (admin, reason required). PUT semantics: blocking a blocked date is a no-op.
create function app_api.calendar_block(p_auth_user_id uuid, p_worker_id uuid, p_date date, p_reason text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a record;
  v_kind app_private.slot_kind;
begin
  if p_date is null or pg_catalog.char_length(coalesce(p_reason, '')) > 500 then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select * into a from app_private.calendar_actor(p_auth_user_id, p_worker_id);
  if a.as_admin and pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  if p_date < app_private.dhaka_today() then
    raise exception 'date is in the past' using errcode = 'WB422';
  end if;
  v_kind := app_private.lock_slot(a.worker_id, p_date);
  if v_kind in ('held', 'reserved') then
    raise exception 'date unavailable' using errcode = 'WB409';
  end if;
  if v_kind = 'open' then
    update app_private.worker_day_slots
      set kind = 'blocked', private_reason = nullif(pg_catalog.btrim(coalesce(p_reason, '')), '')
      where worker_id = a.worker_id and event_date = p_date;
    insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
      values ('account', a.actor_account, 'calendar.block', 'worker', a.worker_id,
              case when a.as_admin then 'admin' else 'self' end, gen_random_uuid(),
              pg_catalog.jsonb_build_object('date', p_date));
  end if;
  return app_private.calendar_day('blocked', p_date);
end;
$$;

-- API-32 (own) / API-61 (admin, reason required). Only a blocked date can be unblocked;
-- an already-open date is a repeat-safe no-op; held/reserved conflict.
create function app_api.calendar_unblock(p_auth_user_id uuid, p_worker_id uuid, p_date date, p_reason text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a record;
  v_kind app_private.slot_kind;
begin
  if p_date is null or pg_catalog.char_length(coalesce(p_reason, '')) > 1000 then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select * into a from app_private.calendar_actor(p_auth_user_id, p_worker_id);
  if a.as_admin and pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  if p_date < app_private.dhaka_today() then
    raise exception 'date is in the past' using errcode = 'WB422';
  end if;
  v_kind := app_private.lock_slot(a.worker_id, p_date);
  if v_kind in ('held', 'reserved') then
    raise exception 'date unavailable' using errcode = 'WB409';
  end if;
  if v_kind = 'blocked' then
    update app_private.worker_day_slots set kind = 'open', private_reason = null
      where worker_id = a.worker_id and event_date = p_date;
    insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code, correlation_id, redacted_meta)
      values ('account', a.actor_account, 'calendar.unblock', 'worker', a.worker_id,
              case when a.as_admin then 'admin' else 'self' end, gen_random_uuid(),
              pg_catalog.jsonb_build_object('date', p_date, 'reasonLength', pg_catalog.char_length(coalesce(p_reason, ''))));
  end if;
end;
$$;

-- Durable expiry sweep for the scheduler (app_operator): stale holds -> expired bookings.
create function app_api.expire_stale_holds(p_limit integer default 100)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  s record;
  n integer := 0;
begin
  for s in
    select worker_id, event_date from app_private.worker_day_slots
    where kind = 'held' and hold_expires_at <= pg_catalog.now()
    order by hold_expires_at, worker_id, event_date
    limit least(greatest(p_limit, 1), 500)
  loop
    if app_private.lock_slot(s.worker_id, s.event_date) = 'open' then
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

-- Ownership and execution.
grant create on schema app_private, app_api to wb_calendar_owner;
alter function app_private.dhaka_today() owner to wb_calendar_owner;
alter function app_private.calendar_actor(uuid, uuid) owner to wb_calendar_owner;
alter function app_private.lock_slot(uuid, date) owner to wb_calendar_owner;
alter function app_private.calendar_day(text, date) owner to wb_calendar_owner;
alter function app_api.calendar_read(uuid, uuid, date, date) owner to wb_calendar_owner;
alter function app_api.calendar_block(uuid, uuid, date, text) owner to wb_calendar_owner;
alter function app_api.calendar_unblock(uuid, uuid, date, text) owner to wb_calendar_owner;
alter function app_api.expire_stale_holds(integer) owner to wb_calendar_owner;
revoke create on schema app_private, app_api from wb_calendar_owner;

revoke all on function
  app_private.dhaka_today(), app_private.calendar_actor(uuid, uuid), app_private.lock_slot(uuid, date),
  app_private.calendar_day(text, date), app_api.calendar_read(uuid, uuid, date, date),
  app_api.calendar_block(uuid, uuid, date, text), app_api.calendar_unblock(uuid, uuid, date, text),
  app_api.expire_stale_holds(integer)
  from public, anon, authenticated, service_role;
grant execute on function app_api.calendar_read(uuid, uuid, date, date) to app_read;
grant execute on function app_api.calendar_block(uuid, uuid, date, text), app_api.calendar_unblock(uuid, uuid, date, text)
  to app_mutate;
grant execute on function app_api.expire_stale_holds(integer) to app_operator;
