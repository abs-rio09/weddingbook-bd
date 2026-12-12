-- B07-01: worker/date calendar, block/unblock, stale-hold expiry.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
create function pg_temp.kind(w integer, d date) returns text language sql as $$
  select kind::text from app_private.worker_day_slots where worker_id = pg_temp.sid('worker', w) and event_date = d
$$;
-- A pending booking holding worker w on date d, expiring at e (fictional guest).
create function pg_temp.hold(n integer, w integer, d date, e timestamptz) returns uuid language plpgsql as $$
declare
  g uuid := pg_temp.sid('cal-guest', n);
  b uuid := pg_temp.sid('cal-booking', n);
begin
  insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
    values (g, 'ct', 'hmac-cal-' || n, now(), 1);
  insert into app_private.bookings (id, reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values (b, 'WB-CAL' || lpad(n::text, 5, '0'), g, pg_temp.sid('worker', w), pg_temp.sid('offer', w * 10 + 1),
      pg_temp.sid('city', ((w - 1) % 4) + 1), d, 'wedding', 1, '{"title":"Demo"}', pg_temp.sid('policy', 1),
      2000000, 600000, 1400000, e);
  insert into app_private.worker_day_slots (worker_id, event_date, kind, booking_id, hold_expires_at)
    values (pg_temp.sid('worker', w), d, 'held', b, e)
    on conflict (worker_id, event_date) do update set kind = 'held', booking_id = b, hold_expires_at = e;
  return b;
end;
$$;

select plan(30);

-- Execution boundary
select ok(has_function_privilege('app_read', 'app_api.calendar_read(uuid,uuid,date,date)', 'execute'), 'app_read may read calendars');
select ok(not has_function_privilege('app_read', 'app_api.calendar_block(uuid,uuid,date,text)', 'execute'), 'app_read may not block');
select ok(has_function_privilege('app_mutate', 'app_api.calendar_unblock(uuid,uuid,date,text)', 'execute'), 'app_mutate may unblock');
select ok(has_function_privilege('app_operator', 'app_api.expire_stale_holds(integer)', 'execute'), 'operator may sweep holds');
select ok(not has_function_privilege('app_mutate', 'app_api.expire_stale_holds(integer)', 'execute'), 'app_mutate may not sweep');
select ok(not has_function_privilege('anon', 'app_api.calendar_read(uuid,uuid,date,date)', 'execute'), 'anon has no calendar');

-- Reading
select is(app_api.calendar_read(pg_temp.sid('user', 1), null, '2027-01-15', '2027-01-16') -> 'dates',
  '[{"date":"2027-01-15","kind":"open","allowedActions":["block_date"]},{"date":"2027-01-16","kind":"blocked","allowedActions":["unblock_date"]}]'::jsonb,
  'worker sees own kinds and allowed actions');
select is(app_api.calendar_read(pg_temp.sid('user', 1), null, '2026-01-01', '2026-01-01') #>> '{dates,0,kind}', 'past',
  'past dates are past with no actions');
select throws_ok($$select app_api.calendar_read(pg_temp.sid('user', 1), null, '2027-01-01', '2027-04-01')$$, '22023', null,
  'range over 90 days rejected');
select is(app_api.calendar_read(pg_temp.sid('user', 101), pg_temp.sid('worker', 1), '2027-01-16', '2027-01-16') ->> 'workerId',
  pg_temp.sid('worker', 1)::text, 'admin reads a worker calendar');

-- Who may act
select throws_ok($$select app_api.calendar_read(pg_temp.sid('user', 102), null, '2027-02-01', '2027-02-01')$$, '42501', null,
  'customer has no calendar');
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 29), null, '2027-02-01', null)$$, '42501', null,
  'suspended worker account cannot block');
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 2), pg_temp.sid('worker', 1), '2027-02-01', 'x')$$, '42501', null,
  'a worker cannot act on another worker');
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 101), null, '2027-02-01', 'x')$$, '42501', null,
  'admin has no own calendar');

-- Block / unblock (worker)
select is(app_api.calendar_block(pg_temp.sid('user', 1), null, '2027-02-01', ' family event ') ->> 'kind', 'blocked', 'worker blocks an open date');
select is(app_api.calendar_block(pg_temp.sid('user', 1), null, '2027-02-01', null) ->> 'kind', 'blocked', 'blocking again is a no-op');
select is((select count(*)::int from app_private.audit_events where action = 'calendar.block'
           and target_id = pg_temp.sid('worker', 1) and redacted_meta ->> 'date' = '2027-02-01'), 1, 'one audit row for one change');
select lives_ok($$select app_api.calendar_unblock(pg_temp.sid('user', 1), null, '2027-02-01', null)$$, 'worker unblocks');
select is(pg_temp.kind(1, '2027-02-01'), 'open', 'unblocked date is open');
select lives_ok($$select app_api.calendar_unblock(pg_temp.sid('user', 1), null, '2027-02-01', null)$$, 'unblocking an open date is a no-op');
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 1), null, '2026-01-01', null)$$, 'WB422', null,
  'past date cannot be blocked');

-- Admin needs a reason
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 101), pg_temp.sid('worker', 2), '2027-02-02', '  ')$$, '22023', null,
  'admin block without reason rejected');
select is(app_api.calendar_block(pg_temp.sid('user', 101), pg_temp.sid('worker', 2), '2027-02-02', 'ops hold') ->> 'kind', 'blocked',
  'admin blocks with a reason');

-- Holds and reservations are never overwritten
select pg_temp.hold(1, 3, '2027-03-01', now() + interval '10 minutes');
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 3), null, '2027-03-01', null)$$, 'WB409', null,
  'a live hold cannot be blocked');
select throws_ok($$select app_api.calendar_unblock(pg_temp.sid('user', 3), null, '2027-03-01', null)$$, 'WB409', null,
  'a live hold cannot be unblocked');
update app_private.worker_day_slots set kind = 'reserved', hold_expires_at = null
  where worker_id = pg_temp.sid('worker', 3) and event_date = '2027-03-01';
select throws_ok($$select app_api.calendar_block(pg_temp.sid('user', 101), pg_temp.sid('worker', 3), '2027-03-01', 'x')$$, 'WB409', null,
  'a reserved date cannot be blocked, even by admin');

-- Stale hold: expired inside the slot lock, then blockable
select pg_temp.hold(2, 4, '2027-03-02', now() - interval '1 minute');
select is(app_api.calendar_block(pg_temp.sid('user', 4), null, '2027-03-02', null) ->> 'kind', 'blocked', 'stale hold is reclaimed');
select is((select status::text from app_private.bookings where id = pg_temp.sid('cal-booking', 2)), 'expired',
  'reclaimed hold expires its pending booking');

-- Sweep
select pg_temp.hold(3, 5, '2027-03-03', now() - interval '1 minute');
select is(app_api.expire_stale_holds(10), 1, 'sweep expires exactly the stale hold');
select is(pg_temp.kind(5, '2027-03-03'), 'open', 'swept slot is open again');

select * from finish();
rollback;
