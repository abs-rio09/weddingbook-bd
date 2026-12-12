-- B06-05: guest challenges, grants, durable rate limits, outbox.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
create function pg_temp.tid(n integer) returns uuid language sql immutable as $$ select pg_temp.sid('guest-test', n) $$;
-- start(challenge n, purpose, destination, scope, ip, reference, grant)
create function pg_temp.start(n integer, purpose text, dest text, scope text, ip text,
                              ref text default null, grant_digest text default null) returns jsonb
language sql volatile as $$
  select app_api.guest_start_challenge(pg_temp.tid(n), purpose, dest, scope, 'ct-contact', 1,
    'code-' || n, 'pre-1', ip, 'ct-payload', ref, grant_digest)
$$;

select plan(29);

-- Execution boundary
select ok(has_function_privilege('app_mutate', 'app_api.guest_start_challenge(uuid,text,text,text,text,integer,text,text,text,text,text,text)', 'execute'),
  'app_mutate may start challenges');
select ok(not has_function_privilege('app_read', 'app_api.guest_verify_challenge(uuid,text,text,text,text)', 'execute'),
  'app_read may not verify challenges');
select ok(has_function_privilege('app_read', 'app_api.guest_session(text)', 'execute'), 'app_read may read guest session');
select ok(not has_function_privilege('anon', 'app_api.guest_session(text)', 'execute'), 'anon may not read guest session');
select ok(has_function_privilege('app_delivery', 'app_api.outbox_claim(integer)', 'execute'), 'app_delivery may claim outbox');
select ok(not has_function_privilege('app_mutate', 'app_api.outbox_claim(integer)', 'execute'), 'app_mutate may not claim outbox');
select ok(not has_function_privilege('service_role', 'app_api.guest_logout(text)', 'execute'), 'service_role has no guest routines');

-- Checkout: start, wrong code, right code
select is(pg_temp.start(1, 'checkout', 'dest-a', 'scope-a', 'ip-1') ->> 'codeLength', '8', 'checkout challenge starts');
select is((select count(*)::int from app_private.notification_outbox where challenge_id = pg_temp.tid(1)), 1,
  'checkout queues exactly one OTP message');
select is(pg_temp.start(2, 'checkout', 'dest-a', 'scope-a', 'ip-1') ->> 'rateLimited', 'true', 'resend within 60s is limited');
select is(app_api.guest_verify_challenge(pg_temp.tid(1), 'wrong', 'pre-1', repeat('g', 64)) ->> 'ok', 'false', 'wrong code fails');
select is((select attempt_count from app_private.guest_challenges where id = pg_temp.tid(1)), 1, 'failed attempt is recorded');
select is(app_api.guest_verify_challenge(pg_temp.tid(1), 'code-1', 'pre-other', repeat('g', 64)) ->> 'ok', 'false',
  'code from another pre-session fails');
select is(app_api.guest_verify_challenge(pg_temp.tid(1), 'code-1', 'pre-1', repeat('g', 64)) ->> 'scope', 'checkout',
  'right code yields a checkout grant');
select is(app_api.guest_verify_challenge(pg_temp.tid(1), 'code-1', 'pre-1', repeat('h', 64)) ->> 'ok', 'false',
  'challenge is single use');
select is(app_api.guest_session(repeat('g', 64)) ->> 'scope', 'checkout', 'session reads own grant');
select is(app_api.guest_session(repeat('z', 64)), null, 'unknown grant has no session');
select lives_ok($$select app_api.guest_logout(repeat('g', 64))$$, 'logout succeeds');
select is(app_api.guest_session(repeat('g', 64)), null, 'revoked grant has no session');

-- Lockout after 5 failures
select pg_temp.start(3, 'checkout', 'dest-b', 'scope-b', 'ip-2');
select app_api.guest_verify_challenge(pg_temp.tid(3), 'bad', 'pre-1', repeat('i', 64)) from generate_series(1, 5);
select is((select status::text from app_private.guest_challenges where id = pg_temp.tid(3)), 'locked', '5 failures lock');
select is(app_api.guest_verify_challenge(pg_temp.tid(3), 'code-3', 'pre-1', repeat('i', 64)) ->> 'ok', 'false',
  'locked challenge rejects the right code');

-- Track: real booking vs decoy
insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
  values (pg_temp.tid(100), 'ct-guest', 'dest-guest', now(), 1);
insert into app_private.bookings (id, reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
    offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
  values (pg_temp.tid(101), 'WB-TRACK001', pg_temp.tid(100), pg_temp.sid('worker', 1), pg_temp.sid('offer', 11),
    pg_temp.sid('city', 1), '2027-03-01', 'wedding', 1, '{"title":"Demo"}', pg_temp.sid('policy', 1),
    2000000, 600000, 1400000, now() + interval '15 minutes');

select is(pg_temp.start(4, 'track', 'dest-other', 'scope-t1', 'ip-3', 'WB-TRACK001') ->> 'codeLength', '8',
  'mismatched track looks identical to the caller');
select is((select count(*)::int from app_private.notification_outbox where challenge_id = pg_temp.tid(4)), 0,
  'decoy track challenge is never delivered');
select is(app_api.guest_verify_challenge(pg_temp.tid(4), 'code-4', 'pre-1', repeat('j', 64)) ->> 'ok', 'false',
  'decoy challenge can never verify');
select pg_temp.start(5, 'track', 'dest-guest', 'scope-t2', 'ip-3', 'WB-TRACK001');
select is(app_api.guest_verify_challenge(pg_temp.tid(5), 'code-5', 'pre-1', repeat('k', 64)) ->> 'bookingId',
  pg_temp.tid(101)::text, 'matching track yields a booking grant');

-- Step-up requires the live booking grant and binds to it
select throws_ok($$select pg_temp.start(6, 'step_up', null, null, 'ip-4', null, repeat('x', 64))$$, '28000', null,
  'step-up without a grant is refused');
select pg_temp.start(7, 'step_up', null, null, 'ip-4', null, repeat('k', 64));
select is(app_api.guest_verify_challenge(pg_temp.tid(7), 'code-7', 'pre-1', repeat('l', 64), repeat('k', 64)) ->> 'stepUp',
  'true', 'step-up refreshes the booking grant');

-- Outbox claim and completion purge the OTP payload
grant app_delivery to postgres;  -- test-only, rolled back
grant usage on schema extensions to app_delivery;
set local role app_delivery;
select is(jsonb_array_length(app_api.outbox_claim(10))::int, 4, 'worker leases the four real OTP messages (no decoy)');
reset role;
select app_api.outbox_complete(id, true) from app_private.notification_outbox where challenge_id = pg_temp.tid(1);
select is((select payload_ciphertext from app_private.notification_outbox where challenge_id = pg_temp.tid(1)), null,
  'delivered OTP payload is purged');

select * from finish();
rollback;
