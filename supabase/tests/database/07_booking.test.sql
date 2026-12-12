-- B07-02: policy, quote and checkout reservation.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
create function pg_temp.policy() returns uuid language sql as $$ select pg_temp.sid('policy', 1) $$;
-- create(mode, user, grant, key, fingerprint, worker, date, version, policy, city, email hmac)
create function pg_temp.book(mode text, u uuid, gd text, k text, fp text, w integer, d date,
                             v integer default 1, pol uuid default null, city uuid default null, eh text default null)
returns jsonb language sql volatile as $$
  select app_api.booking_create(mode, u, gd, k, fp, pg_temp.sid('offer', w * 10 + 1), v, d,
    coalesce(city, pg_temp.sid('city', ((w - 1) % 4) + 1)), 'wedding', 120, coalesce(pol, pg_temp.policy()), eh,
    'ct-name', 'ct-email', 'ct-phone', 'ct-address', null, 1)
$$;
create function pg_temp.guest(n integer, hmac text) returns text language plpgsql as $$
declare
  g uuid := pg_temp.sid('bk-guest', n);
begin
  insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
    values (g, 'ct', hmac, now(), 1);
  insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
    values (g, 'checkout', repeat(n::text, 64), now() + interval '30 minutes', now());
  return repeat(n::text, 64);
end;
$$;

select plan(34);

-- Execution boundary
select ok(has_function_privilege('app_read', 'app_api.checkout_quote(uuid,date,uuid,integer)', 'execute'), 'app_read may quote');
select ok(has_function_privilege('app_read', 'app_api.policy_current()', 'execute'), 'app_read may read the policy');
select ok(not has_function_privilege('app_read', 'app_api.booking_create(text,uuid,text,text,text,uuid,integer,date,uuid,text,integer,uuid,text,text,text,text,text,text,integer)', 'execute'),
  'app_read may not create bookings');
select ok(has_function_privilege('app_mutate', 'app_api.booking_create(text,uuid,text,text,text,uuid,integer,date,uuid,text,integer,uuid,text,text,text,text,text,text,integer)', 'execute'),
  'app_mutate may create bookings');
select ok(not has_function_privilege('anon', 'app_api.checkout_quote(uuid,date,uuid,integer)', 'execute'), 'anon may not quote');

-- API-64
select ok(app_api.policy_current() ->> 'contentDigest' ~ '^[a-f0-9]{64}$', 'policy digest is a sha256 hex');
select is(app_api.policy_current() ->> 'demoOnly', 'true', 'policy is demo only');

-- API-14 quote
select is(app_api.checkout_quote(pg_temp.sid('offer', 11), '2027-02-10', pg_temp.sid('city', 1), 100)
          - 'expiresAt' - 'offerId' - 'workerId' - 'policyId' - 'eventCityId' - 'eventDate',
  '{"offerVersion":1,"available":true,"totalMinor":"850000","advanceMinor":"255000","balanceMinor":"595000","currency":"BDT"}'::jsonb,
  'quote: exact poisha, 30% advance, balance, advisory availability');
select is(app_api.checkout_quote(pg_temp.sid('offer', 11), '2027-01-16', pg_temp.sid('city', 1), null) ->> 'available', 'false',
  'blocked date quotes as unavailable');
select throws_ok($$select app_api.checkout_quote(pg_temp.sid('offer', 11), '2027-02-10', pg_temp.sid('city', 2), null)$$,
  'WB423', null, 'another city is unsupported');
select is(app_api.checkout_quote(pg_temp.sid('offer', 19), '2027-02-10', pg_temp.sid('city', 1), null), null, 'inactive offer has no quote');
select is(app_api.checkout_quote(pg_temp.sid('offer', 271), '2027-02-10', pg_temp.sid('city', 3), null), null,
  'pending worker has no quote');
select throws_ok($$select app_api.checkout_quote(pg_temp.sid('offer', 11), '2026-01-01', pg_temp.sid('city', 1), null)$$,
  '22023', null, 'past date rejected');

-- API-15 customer
select is(pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000001', 'fp-1', 1, '2027-02-10') ->> 'status',
  'pending_payment', 'customer books an open date');
select is((select kind::text from app_private.worker_day_slots where worker_id = pg_temp.sid('worker', 1) and event_date = '2027-02-10'),
  'held', 'the slot is held by the booking');
select is((select (total_minor, advance_minor, balance_minor)::text from app_private.bookings b
           join app_private.worker_day_slots s on s.booking_id = b.id
           where s.worker_id = pg_temp.sid('worker', 1) and s.event_date = '2027-02-10'),
  '(850000,255000,595000)', 'server-computed amounts are stored');
select ok((select count(*) = 1 from app_private.booking_contacts c join app_private.bookings b on b.id = c.booking_id
           where b.customer_id = pg_temp.sid('account', 102)), 'contact ciphertext stored once');
select is(pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000001', 'fp-1', 1, '2027-02-10') ->> 'replay',
  'true', 'exact retry replays the same booking');
select is((select count(*)::int from app_private.bookings where customer_id = pg_temp.sid('account', 102)), 1, 'replay creates nothing');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000001', 'fp-other', 1, '2027-02-10')$$,
  'WB412', null, 'same key with a different body conflicts');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000002', 'fp-2', 1, '2027-02-10')$$,
  'WB409', null, 'one hold per worker/date');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000003', 'fp-3', 2, '2027-02-11', 2)$$,
  'WB410', null, 'stale offer version must re-quote');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000004', 'fp-4', 2, '2027-02-11', 1, pg_temp.sid('x', 1))$$,
  'WB411', null, 'outdated policy must re-consent');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 102), null, 'cust-key-000000005', 'fp-5', 2, '2027-02-11', 1, null, pg_temp.sid('city', 1))$$,
  'WB423', null, 'event city must be the worker city');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('user', 101), null, 'cust-key-000000006', 'fp-6', 2, '2027-02-11')$$,
  '42501', null, 'an admin cannot book as a customer');
select throws_ok($$select pg_temp.book('customer', pg_temp.sid('nobody', 1), null, 'cust-key-000000007', 'fp-7', 2, '2027-02-11')$$,
  'WB401', null, 'unknown identity needs auth');

-- API-15 guest
select pg_temp.guest(7, 'dest-guest-7');
select throws_ok($$select pg_temp.book('guest', null, repeat('7', 64), 'guest-key-00000001', 'fp-g', 3, '2027-02-12', 1, null, null, 'dest-other')$$,
  'WB402', null, 'contact email must be the verified destination');
select is(pg_temp.book('guest', null, repeat('7', 64), 'guest-key-00000001', 'fp-g', 3, '2027-02-12', 1, null, null, 'dest-guest-7') ->> 'status',
  'pending_payment', 'verified guest books without an account');
select is((select scope::text || ':' || (booking_id is not null)::text from app_private.guest_grants where token_digest = repeat('7', 64)),
  'booking:true', 'checkout grant converted to this booking');
select is(pg_temp.book('guest', null, repeat('7', 64), 'guest-key-00000001', 'fp-g', 3, '2027-02-12', 1, null, null, 'dest-guest-7') ->> 'replay',
  'true', 'converted grant may replay its own key');
select throws_ok($$select pg_temp.book('guest', null, repeat('7', 64), 'guest-key-00000002', 'fp-g2', 4, '2027-02-13', 1, null, null, 'dest-guest-7')$$,
  'WB402', null, 'no second booking under a converted grant');
select is((select count(*)::int from auth.users where email like 'dest-guest%'), 0, 'guest checkout never creates an auth user');

-- Stale hold on the date is reclaimed by a new checkout
update app_private.worker_day_slots set hold_expires_at = now() - interval '1 minute'
  where worker_id = pg_temp.sid('worker', 1) and event_date = '2027-02-10';
update app_private.bookings set hold_expires_at = now() - interval '1 minute'
  where customer_id = pg_temp.sid('account', 102);
select pg_temp.guest(8, 'dest-guest-8');
select is(pg_temp.book('guest', null, repeat('8', 64), 'guest-key-00000003', 'fp-g3', 1, '2027-02-10', 1, null, null, 'dest-guest-8') ->> 'status',
  'pending_payment', 'expired hold is reclaimed by the new checkout');
select is((select status::text from app_private.bookings where customer_id = pg_temp.sid('account', 102)), 'expired',
  'the earlier pending booking expired');

select * from finish();
rollback;
