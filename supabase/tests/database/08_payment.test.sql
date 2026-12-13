-- B07-03: payment attempts, validated evidence, single allocation, cases, admin.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
-- Guest n with a live checkout grant; returns the grant digest.
create function pg_temp.guest(n integer) returns text language plpgsql as $$
begin
  insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version)
    values (pg_temp.sid('pay-guest', n), 'ct', 'pay-dest-' || n, now(), 1);
  insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
    values (pg_temp.sid('pay-guest', n), 'checkout', repeat(n::text, 64), now() + interval '30 minutes', now());
  return repeat(n::text, 64);
end;
$$;
-- Booking for worker w on date d (guest n, or the customer fixture when n is null); returns booking id.
create function pg_temp.book(n integer, w integer, d date) returns uuid language sql volatile as $$
  select (app_api.booking_create(case when n is null then 'customer' else 'guest' end,
    case when n is null then pg_temp.sid('user', 102) end, case when n is not null then repeat(n::text, 64) end,
    'pay-key-' || coalesce(n, 0) || '-' || w || '-abcdef', 'fp', pg_temp.sid('offer', w * 10 + 1), 1, d,
    pg_temp.sid('city', ((w - 1) % 4) + 1), 'wedding', null, pg_temp.sid('policy', 1),
    case when n is not null then 'pay-dest-' || n end, 'ct', 'ct', 'ct', 'ct', null, 1) ->> 'id')::uuid
$$;
create function pg_temp.start(b uuid, n integer, tran text) returns jsonb language sql volatile as $$
  select app_api.payment_start(b, case when n is null then pg_temp.sid('user', 102) end,
    case when n is not null then repeat(n::text, 64) end, 'fake', tran)
$$;
create function pg_temp.evidence(tran text, status text, val text, amount bigint, risk integer default 0,
                                 cur text default 'BDT') returns text language sql volatile as $$
  select app_api.payment_apply_evidence('fake', tran, 'ipn', status, val, 'bank-' || val, amount, cur, risk) ->> 'outcome'
$$;
create function pg_temp.bstatus(b uuid) returns text language sql as $$ select status::text from app_private.bookings where id = b $$;

select plan(43);

-- Execution boundary
select ok(has_function_privilege('app_mutate', 'app_api.payment_start(uuid,uuid,text,text,text)', 'execute'), 'app_mutate may start payments');
select ok(not has_function_privilege('app_mutate', 'app_api.payment_apply_evidence(text,text,text,text,text,text,bigint,text,integer)', 'execute'),
  'app_mutate may not apply provider evidence');
select ok(has_function_privilege('app_payment', 'app_api.payment_apply_evidence(text,text,text,text,text,text,bigint,text,integer)', 'execute'),
  'app_payment applies validated evidence');
select ok(not has_function_privilege('app_payment', 'app_api.payment_start(uuid,uuid,text,text,text)', 'execute'), 'app_payment may not start for users');
select ok(has_function_privilege('app_payment', 'app_api.payment_due_checks(integer)', 'execute'), 'app_payment polls due attempts');
select ok(not has_function_privilege('anon', 'app_api.payment_status(uuid,uuid,text)', 'execute'), 'anon has no payment routines');

-- Customer booking B1: start, session, verified capture -> single allocation
create temp table t (k text primary key, v uuid);
insert into t values ('b1', pg_temp.book(null, 1, '2027-02-10'));
select is(pg_temp.start((select v from t where k = 'b1'), null, 'TRAN0000000000000001') - 'attemptId' - 'sessionCiphertext',
  '{"status":"initiated","created":true,"merchantTranId":"TRAN0000000000000001","expectedMinor":"255000"}'::jsonb,
  'attempt created for the exact advance');
select is(pg_temp.start((select v from t where k = 'b1'), null, 'TRAN0000000000000002') ->> 'created', 'false',
  'an unresolved attempt is returned, never a second one');
select is((select count(*)::int from app_private.payment_attempts where booking_id = (select v from t where k = 'b1')), 1, 'one attempt');
select throws_ok($$select pg_temp.start((select v from t where k = 'b1'), 9, 'TRAN0000000000000003')$$, 'P0002', null,
  'a stranger cannot pay someone else''s booking');
select lives_ok($$select app_api.payment_session_set((select id from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000001'),
  'v1.1.x.y', 1, now() + interval '10 minutes')$$, 'session stored');
select is((select status::text from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000001'), 'pending', 'attempt pending');
select is(pg_temp.evidence('TRAN0000000000000001', 'captured', 'VAL1', 255000), 'allocated', 'verified matching capture allocates');
select is(pg_temp.bstatus((select v from t where k = 'b1')), 'confirmed', 'booking confirmed');
select is((select kind::text from app_private.worker_day_slots where booking_id = (select v from t where k = 'b1')), 'reserved', 'slot reserved');
select is(pg_temp.evidence('TRAN0000000000000001', 'captured', 'VAL1', 255000), 'duplicate', 'same evidence is deduplicated');
select is(pg_temp.evidence('TRAN0000000000000001', 'failed', null, null), 'ignored_validated', 'a later failure never downgrades');
select is(pg_temp.evidence('TRAN0000000000000001', 'captured', 'VAL1B', 255000), 'extra_capture', 'a second capture opens a case');
select is((select count(*)::int from app_private.payment_allocations where booking_id = (select v from t where k = 'b1')), 1,
  'exactly one allocation');
select is(app_api.payment_status((select v from t where k = 'b1'), pg_temp.sid('user', 102), null)
          - 'attempts' - 'allowedActions',
  '{"captureStatus":"validated","allocationStatus":"allocated","refundStatus":"none","reviewRequired":true,"verifiedAdvanceMinor":"255000","outstandingMinor":"595000"}'::jsonb,
  'owner sees a sanitized summary');
select throws_ok($$select pg_temp.start((select v from t where k = 'b1'), null, 'TRAN0000000000000004')$$, 'WB424', null,
  'a confirmed booking is not payable again');

-- Guest booking B2: verified amount mismatch -> case, no allocation
select pg_temp.guest(2);
insert into t values ('b2', pg_temp.book(2, 2, '2027-02-11'));
select is(pg_temp.start((select v from t where k = 'b2'), 2, 'TRAN0000000000000020') ->> 'expectedMinor', '270000', 'guest starts with a booking grant');
select is(pg_temp.evidence('TRAN0000000000000020', 'captured', 'VAL2', 100), 'amount_mismatch', 'wrong amount is a case');
select is(pg_temp.bstatus((select v from t where k = 'b2')), 'pending_payment', 'mismatch never confirms');

-- B3: definitive failure, then retry with a fresh attempt
select pg_temp.guest(3);
insert into t values ('b3', pg_temp.book(3, 3, '2027-02-12'));
select pg_temp.start((select v from t where k = 'b3'), 3, 'TRAN0000000000000030');
select is(pg_temp.evidence('TRAN0000000000000030', 'failed', null, null), 'failed', 'validated failure fails the attempt');
select is(app_api.payment_status((select v from t where k = 'b3'), null, repeat('3', 64)) -> 'allowedActions', '["retry_payment"]'::jsonb,
  'retry offered while the hold is live');
select is(pg_temp.start((select v from t where k = 'b3'), 3, 'TRAN0000000000000031') ->> 'created', 'true', 'retry uses a new transaction id');

-- B4: capture after the hold expired -> late_capture, booking expired, slot not taken
select pg_temp.guest(4);
insert into t values ('b4', pg_temp.book(4, 4, '2027-02-13'));
select pg_temp.start((select v from t where k = 'b4'), 4, 'TRAN0000000000000040');
update app_private.worker_day_slots set hold_expires_at = now() - interval '1 second' where booking_id = (select v from t where k = 'b4');
update app_private.bookings set hold_expires_at = now() - interval '1 second' where id = (select v from t where k = 'b4');
select is(pg_temp.evidence('TRAN0000000000000040', 'captured', 'VAL4', 270000 + 15000), 'amount_mismatch',
  'evidence is checked before anything else (amount)');
select is(pg_temp.bstatus((select v from t where k = 'b4')), 'expired', 'stale hold expired, never resurrected');
select is((select count(*)::int from app_private.payment_allocations where booking_id = (select v from t where k = 'b4')), 0, 'no allocation');

-- B5: high risk
select pg_temp.guest(5);
insert into t values ('b5', pg_temp.book(5, 5, '2027-02-14'));
select pg_temp.start((select v from t where k = 'b5'), 5, 'TRAN0000000000000050');
select is(pg_temp.evidence('TRAN0000000000000050', 'captured', 'VAL5', (select advance_minor from app_private.bookings where id = (select v from t where k = 'b5')), 1),
  'high_risk', 'risky capture stays unallocated');

-- B6: correct amount but after expiry -> late_capture
select pg_temp.guest(6);
insert into t values ('b6', pg_temp.book(6, 6, '2027-02-15'));
select pg_temp.start((select v from t where k = 'b6'), 6, 'TRAN0000000000000060');
update app_private.worker_day_slots set hold_expires_at = now() - interval '1 second' where booking_id = (select v from t where k = 'b6');
select is(pg_temp.evidence('TRAN0000000000000060', 'captured', 'VAL6', (select advance_minor from app_private.bookings where id = (select v from t where k = 'b6'))),
  'late_capture', 'capture after the hold is a late capture');
select is(pg_temp.evidence('TRAN00000000000000ZZ', 'captured', 'VALZ', 1), 'unknown_transaction', 'unknown transaction creates nothing');
select is(pg_temp.evidence('TRAN0000000000000031', 'captured', 'VAL1', 270000), 'provider_id_conflict',
  'a validation id already used elsewhere is never reassigned');

-- Polling
update app_private.payment_attempts set next_check_at = now() - interval '1 minute', initiation_lease_until = now() - interval '1 second'
  where merchant_tran_id = 'TRAN0000000000000031';  -- initiation lease ran out
select ok(app_api.payment_due_checks(50) @> '[{"merchantTranId":"TRAN0000000000000031"}]', 'an unresolved due attempt is leased for polling');
select ok(not (app_api.payment_due_checks(50) @> '[{"merchantTranId":"TRAN0000000000000031"}]'), 'a leased attempt is not handed out twice');

-- Admin
select throws_ok($$select app_api.payment_admin_recheck(pg_temp.sid('user', 102), (select id from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000020'), 'x')$$,
  '42501', null, 'only an admin may recheck');
select is(app_api.payment_admin_recheck(pg_temp.sid('user', 101), (select id from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000020'), 'check') ->> 'accepted',
  'true', 'admin schedules a recheck');
select throws_ok($$select app_api.payment_admin_refund_record(pg_temp.sid('user', 101), (select id from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000001'), 'R1', 999999, 'too much')$$,
  'WB424', null, 'refund cannot exceed verified funds');
select is(app_api.payment_admin_refund_record(pg_temp.sid('user', 101), (select id from app_private.payment_attempts where merchant_tran_id = 'TRAN0000000000000001'), 'R1', 100000, 'partial') ->> 'status',
  'requested', 'refund is only a request until independently verified');
select throws_ok($$select app_api.reconciliation_resolve(pg_temp.sid('user', 101),
    (select id from app_private.reconciliation_cases where reason_code = 'amount_mismatch' and booking_id = (select v from t where k = 'b2')),
    'verified_no_funds', (select e.id from app_private.payment_events e join app_private.payment_attempts a on a.id = e.attempt_id where a.merchant_tran_id = 'TRAN0000000000000020' limit 1), 'no')$$,
  'WB424', null, 'no-funds needs failure evidence');
select is(app_api.reconciliation_resolve(pg_temp.sid('user', 101),
    (select id from app_private.reconciliation_cases where reason_code = 'high_risk'),
    'operational_followup_complete',
    (select e.id from app_private.payment_events e join app_private.payment_attempts a on a.id = e.attempt_id where a.merchant_tran_id = 'TRAN0000000000000050' limit 1),
    'reviewed with provider') ->> 'status', 'resolved', 'admin resolves with allowed code and evidence');
select is(pg_temp.bstatus((select v from t where k = 'b5')), 'pending_payment', 'resolving a case never confirms the booking');

select * from finish();
rollback;
