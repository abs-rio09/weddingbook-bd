-- B07-04 (slice): booking history (API-16) and booking detail (API-17), read-only.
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
    values (pg_temp.sid('hist-guest', n), 'ct', 'hist-dest-' || n, now(), 1);
  insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
    values (pg_temp.sid('hist-guest', n), 'checkout', repeat(n::text, 64), now() + interval '30 minutes', now());
  return repeat(n::text, 64);
end;
$$;
create function pg_temp.book(n integer, w integer, d date) returns uuid language sql volatile as $$
  select (app_api.booking_create(case when n is null then 'customer' else 'guest' end,
    case when n is null then pg_temp.sid('user', 102) end, case when n is not null then repeat(n::text, 64) end,
    'hist-key-' || coalesce(n, 0) || '-' || w || '-abcdef', 'fp', pg_temp.sid('offer', w * 10 + 1), 1, d,
    pg_temp.sid('city', ((w - 1) % 4) + 1), 'wedding', null, pg_temp.sid('policy', 1),
    case when n is not null then 'hist-dest-' || n end, 'ct-name', 'ct-email', 'ct-phone', 'ct-address', null, 1) ->> 'id')::uuid
$$;
create function pg_temp.list(st text, after_c timestamptz, after_id uuid, lim integer) returns jsonb language sql as $$
  select app_api.booking_list(pg_temp.sid('user', 102), st, after_c, after_id, lim)
$$;

select plan(24);

-- Execution boundary
select ok(has_function_privilege('app_read', 'app_api.booking_list(uuid,text,timestamptz,uuid,integer)', 'execute'),
  'app_read may list bookings');
select ok(has_function_privilege('app_read', 'app_api.booking_detail(uuid,uuid,text)', 'execute'), 'app_read may read a booking');
select ok(not has_function_privilege('app_mutate', 'app_api.booking_detail(uuid,uuid,text)', 'execute'),
  'app_mutate may not (read pool only)');
select ok(not has_function_privilege('app_read', 'app_private.booking_reader(uuid,uuid,text)', 'execute'),
  'the owner check is private');
select is((select provolatile::text from pg_proc where proname = 'booking_detail'), 's', 'detail is STABLE (no writes)');

-- Fixtures: three customer bookings (different workers/dates), two guest bookings.
select pg_temp.guest(1);
select pg_temp.guest(2);
create temp table b as select
  pg_temp.book(null, 3, current_date + 40) as c1,
  pg_temp.book(null, 4, current_date + 41) as c2,
  pg_temp.book(null, 6, current_date + 42) as c3,
  pg_temp.book(1, 7, current_date + 43) as g1,
  pg_temp.book(2, 8, current_date + 44) as g2;
-- All rows share now() in this transaction, so the (createdAt, id) tie-break decides the order.
create temp table expected as
  select id, row_number() over (order by created_at desc, id desc) as n from app_private.bookings
  where customer_id = pg_temp.sid('account', 102);

-- API-16: own bookings only, newest first, keyset cursor
select is(jsonb_array_length(pg_temp.list(null, null, null, 10) -> 'items'), 3, 'customer sees exactly their 3 bookings');
select is(pg_temp.list(null, null, null, 10) -> 'items' -> 0 ->> 'id', (select id::text from expected where n = 1),
  'newest first ((createdAt, id) descending)');
select is(pg_temp.list(null, null, null, 10) -> 'nextCursor', 'null'::jsonb, 'no cursor on the last page');
select is(jsonb_array_length(pg_temp.list(null, null, null, 2) -> 'items'), 2, 'limit respected');
select is(
  (select pg_temp.list(null, (p -> 'nextCursor' ->> 'createdAt')::timestamptz, (p -> 'nextCursor' ->> 'id')::uuid, 2)
     -> 'items' -> 0 ->> 'id' from (select pg_temp.list(null, null, null, 2) as p) x),
  (select id::text from expected where n = 3), 'cursor continues after the last item, no repeats');
select ok(pg_temp.list(null, null, null, 10)::text !~ 'ct-(name|email|phone|address)', 'list carries no contact data');
select is(pg_temp.list(null, null, null, 10) -> 'items' -> 0 ->> 'totalMinor' ~ '^[0-9]+$', true, 'money as integer strings');
update app_private.bookings set status = 'expired' where id = (select c2 from b);
select is(jsonb_array_length(pg_temp.list('expired', null, null, 10) -> 'items'), 1, 'status filter');
select throws_ok($$ select pg_temp.list('nope', null, null, 10) $$, '22023', 'invalid input', 'unknown status refused');
select throws_ok($$ select pg_temp.list(null, null, null, 51) $$, '22023', 'invalid input', 'limit capped at 50');
select throws_ok($$ select app_api.booking_list(pg_temp.sid('user', 101), null, null, null, 10) $$, '42501', 'forbidden',
  'an admin is not a customer here');

-- API-17: customer, guest, others
select is(app_api.booking_detail((select c3 from b), pg_temp.sid('user', 102), null) ->> 'reference' ~ '^WB-', true,
  'customer reads own booking');
select is(app_api.booking_detail((select c3 from b), pg_temp.sid('user', 102), null) -> 'allowedActions',
  '["pay_advance"]'::jsonb, 'live hold: pay_advance only');
select is(app_api.booking_detail((select c2 from b), pg_temp.sid('user', 102), null) -> 'allowedActions', '[]'::jsonb,
  'expired booking: no actions');
select is(app_api.booking_detail((select g1 from b), null, repeat('1', 64)) -> 'contact' ->> 'emailCiphertext', 'ct-email',
  'guest reads its booking; contact leaves as ciphertext');
select throws_ok(format('select app_api.booking_detail(%L, null, %L)', (select g2 from b), repeat('1', 64)), 'P0002',
  'not found', 'guest grant never opens another booking');
select throws_ok(format('select app_api.booking_detail(%L, null, %L)', (select c1 from b), repeat('1', 64)), 'P0002',
  'not found', 'guest grant never opens a customer booking');
select throws_ok(format('select app_api.booking_detail(%L, %L, null)', (select g1 from b), pg_temp.sid('user', 101)), 'P0002',
  'not found', 'another account gets a generic not found');
update app_private.guest_grants set expires_at = now() - interval '1 second' where token_digest = repeat('2', 64);
select throws_ok(format('select app_api.booking_detail(%L, null, %L)', (select g2 from b), repeat('2', 64)), 'P0002',
  'not found', 'expired grant reads nothing');

select * from finish();
rollback;
