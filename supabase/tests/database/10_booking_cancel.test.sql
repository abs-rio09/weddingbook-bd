-- B07-04 (slice 2): booking cancellation (API-18).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
create function pg_temp.guest(n integer) returns text language plpgsql as $$
begin
  insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
    values (pg_temp.sid('cancel-guest', n), 'ct', 'cancel-dest-' || n, now(), 1);
  insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
    values (pg_temp.sid('cancel-guest', n), 'checkout', repeat(n::text, 64), now() + interval '30 minutes', now());
  return repeat(n::text, 64);
end;
$$;
create function pg_temp.book(n integer, w integer, d date) returns uuid language sql volatile as $$
  select (app_api.booking_create(case when n is null then 'customer' else 'guest' end,
    case when n is null then pg_temp.sid('user', 102) end, case when n is not null then repeat(n::text, 64) end,
    'cancel-key-' || coalesce(n, 0) || '-' || w || '-abcdef', 'fp', pg_temp.sid('offer', w * 10 + 1), 1, d,
    pg_temp.sid('city', ((w - 1) % 4) + 1), 'wedding', null, pg_temp.sid('policy', 1),
    case when n is not null then 'cancel-dest-' || n end, 'ct', 'ct', 'ct', 'ct', null, 1) ->> 'id')::uuid
$$;
create function pg_temp.cust(b uuid, k text, fp text default 'fp-1') returns jsonb language sql volatile as $$
  select app_api.booking_cancel(b, pg_temp.sid('user', 102), null, k, fp, 'Plans changed')
$$;
create function pg_temp.gst(b uuid, n integer, k text) returns jsonb language sql volatile as $$
  select app_api.booking_cancel(b, null, repeat(n::text, 64), k, 'fp-g', 'Plans changed')
$$;
create function pg_temp.bstatus(b uuid) returns text language sql as $$ select status::text from app_private.bookings where id = b $$;
create function pg_temp.slot(b uuid) returns text language sql as $$
  select coalesce((select kind::text from app_private.worker_day_slots s join app_private.bookings bk
                   on bk.worker_id = s.worker_id and bk.event_date = s.event_date where bk.id = b), 'none')
$$;

select plan(22);

select ok(has_function_privilege('app_mutate', 'app_api.booking_cancel(uuid,uuid,text,text,text,text)', 'execute'), 'app_mutate may cancel');
select ok(not has_function_privilege('app_read', 'app_api.booking_cancel(uuid,uuid,text,text,text,text)', 'execute'), 'app_read may not');

select pg_temp.guest(1);
select pg_temp.guest(2);
create temp table b as select
  pg_temp.book(null, 3, current_date + 50) as c1,
  pg_temp.book(null, 4, current_date + 51) as c2,
  pg_temp.book(1, 7, current_date + 52) as g1,
  pg_temp.book(2, 8, current_date + 53) as g2;

-- Customer, pending booking: cancelled, hold released, replay, conflict
select is(pg_temp.cust((select c1 from b), 'cancel-c1-000000001') ->> 'status', 'cancelled', 'pending booking is cancelled');
select is(pg_temp.slot((select c1 from b)), 'open', 'its hold is released');
select ok((select cancelled_at is not null from app_private.bookings where id = (select c1 from b)), 'cancelled_at set');
select is(pg_temp.cust((select c1 from b), 'cancel-c1-000000001') ->> 'replay', 'true', 'same key and body replays');
select throws_ok($$ select pg_temp.cust((select c1 from b), 'cancel-c1-000000001', 'fp-other') $$, 'WB412', 'idempotency conflict',
  'same key, different body');
select throws_ok($$ select pg_temp.cust((select c1 from b), 'cancel-c1-000000002') $$, 'WB424', 'booking not cancellable',
  'a cancelled booking cannot change again');
select is((select count(*)::int from app_private.audit_events where target_id = (select c1 from b) and action = 'booking.cancel'), 1,
  'one audit row');

-- Customer, confirmed booking: request only, slot kept
update app_private.bookings set status = 'confirmed', confirmed_at = now() where id = (select c2 from b);
update app_private.worker_day_slots set kind = 'reserved', hold_expires_at = null where booking_id = (select c2 from b);
select is(pg_temp.cust((select c2 from b), 'cancel-c2-000000001') ->> 'status', 'cancellation_requested', 'confirmed -> request');
select is(pg_temp.slot((select c2 from b)), 'reserved', 'the slot stays reserved until a decision');
select is((select count(*)::int from app_private.cancellation_requests where booking_id = (select c2 from b) and status = 'pending'), 1,
  'one pending request');
select throws_ok($$ select pg_temp.cust((select c2 from b), 'cancel-c2-000000002') $$, 'WB424', 'booking not cancellable',
  'no second request');

-- Guest: needs fresh step-up for its own booking only
select throws_ok($$ select pg_temp.gst((select g1 from b), 1, 'cancel-g1-000000001') $$, 'WB403', 'step-up required',
  'guest without step-up refused');
select is(pg_temp.bstatus((select g1 from b)), 'pending_payment', 'nothing changed');
update app_private.guest_grants set step_up_at = now() - interval '11 minutes' where token_digest = repeat('1', 64);
select throws_ok($$ select pg_temp.gst((select g1 from b), 1, 'cancel-g1-000000002') $$, 'WB403', 'step-up required',
  'an old step-up is not enough');
update app_private.guest_grants set step_up_at = now() where token_digest = repeat('1', 64);
select throws_ok($$ select pg_temp.gst((select g2 from b), 1, 'cancel-g1-000000003') $$, 'P0002', 'not found',
  'a grant never cancels another booking');
select is(pg_temp.gst((select g1 from b), 1, 'cancel-g1-000000004') ->> 'status', 'cancelled', 'guest with fresh step-up cancels');
select is(pg_temp.slot((select g1 from b)), 'open', 'guest hold released');

-- Others
select throws_ok(format('select app_api.booking_cancel(%L, %L, null, %L, %L, %L)', (select g2 from b), pg_temp.sid('user', 101),
  'cancel-admin-00000001', 'fp', 'x'), 'P0002', 'not found', 'an admin is not the owner');
select throws_ok($$ select app_api.booking_cancel((select c1 from b), pg_temp.sid('user', 102), null, 'short', 'fp', 'x') $$,
  '22023', 'invalid input', 'bad key');
select throws_ok($$ select app_api.booking_cancel((select c1 from b), pg_temp.sid('user', 102), null, 'cancel-c1-000000009', 'fp', '  ') $$,
  '22023', 'invalid input', 'reason required');

select * from finish();
rollback;
