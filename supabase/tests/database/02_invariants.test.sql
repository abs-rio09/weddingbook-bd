-- Data invariants from docs/data/INVARIANTS.md, enforced at DDL level.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(26);

-- Fictional fixtures (example.invalid style, no real data).
insert into app_private.cities (id, slug, name_en) values
  ('00000000-0000-4000-8000-000000000001', 'test-city', 'Test City');
insert into app_private.service_categories (id, slug, name_en) values
  ('00000000-0000-4000-8000-000000000002', 'test-photography', 'Test Photography');
insert into app_private.accounts (id, role, status) values
  ('00000000-0000-4000-8000-000000000010', 'worker', 'invited'),
  ('00000000-0000-4000-8000-000000000011', 'worker', 'invited'),
  ('00000000-0000-4000-8000-000000000012', 'customer', 'invited');
insert into app_private.worker_profiles (id, account_id, city_id, slug, display_name) values
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000010',
   '00000000-0000-4000-8000-000000000001', 'test-photographer-a', 'Demo Photographer A'),
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000011',
   '00000000-0000-4000-8000-000000000001', 'test-photographer-b', 'Demo Photographer B');
insert into app_private.worker_categories (worker_id, category_id) values
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000002');
insert into app_private.service_offers (id, worker_id, category_id, title, price_minor) values
  ('00000000-0000-4000-8000-000000000030', '00000000-0000-4000-8000-000000000020',
   '00000000-0000-4000-8000-000000000002', 'Full day', 2000000),
  ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000021',
   '00000000-0000-4000-8000-000000000002', 'Half day', 1000000);
insert into app_private.policy_versions (id, policy_kind, version, content_digest, public_document_path, effective_at) values
  ('00000000-0000-4000-8000-000000000040', 'bundle', 'demo-1', 'sha256:demo', '/policies/demo-1', now());
insert into app_private.guest_principals (id, contact_ciphertext, contact_lookup_hmac, verified_at, key_version) values
  ('00000000-0000-4000-8000-000000000050', 'ct', 'hmac-a', now(), 1),
  ('00000000-0000-4000-8000-000000000051', 'ct', 'hmac-b', now(), 1);

-- Accounts
select throws_ok(
  $$insert into app_private.accounts (role, status) values ('customer', 'active')$$,
  '23514', null, 'active account requires an auth identity'
);

-- Money helper: 30% half-up in integer poisha
select is(app_private.advance_minor(2000000), 600000::bigint, 'advance of 20,000 BDT is 6,000 BDT');
select is(app_private.advance_minor(5), 2::bigint, 'advance rounds half up (5 * 30% = 1.5 -> 2)');
select is(app_private.advance_minor(9223372036854775807), 2767011611056432742::bigint, 'advance does not overflow bigint');
select is(app_private.advance_minor(0), null, 'non-positive total has no advance');

-- Bookings: owner XOR
select throws_ok(
  $$insert into app_private.bookings (reference, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values ('WB-NOOWNER1', '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030',
      '00000000-0000-4000-8000-000000000001', '2027-02-14', 'wedding', 1, '{}',
      '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1400000, now() + interval '15 minutes')$$,
  '23514', null, 'booking without owner is rejected'
);
select throws_ok(
  $$insert into app_private.bookings (reference, customer_id, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values ('WB-TWOOWNER', '00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000050',
      '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030',
      '00000000-0000-4000-8000-000000000001', '2027-02-14', 'wedding', 1, '{}',
      '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1400000, now() + interval '15 minutes')$$,
  '23514', null, 'booking with two owners is rejected'
);
select throws_ok(
  $$insert into app_private.bookings (reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values ('WB-BADSUM01', '00000000-0000-4000-8000-000000000050',
      '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030',
      '00000000-0000-4000-8000-000000000001', '2027-02-14', 'wedding', 1, '{}',
      '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1000000, now() + interval '15 minutes')$$,
  '23514', null, 'total must equal advance + balance'
);
select throws_ok(
  $$insert into app_private.bookings (reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values ('WB-WRONGWKR', '00000000-0000-4000-8000-000000000050',
      '00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000030',
      '00000000-0000-4000-8000-000000000001', '2027-02-14', 'wedding', 1, '{}',
      '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1400000, now() + interval '15 minutes')$$,
  '23503', null, 'offer must belong to the booked worker'
);

-- Valid guest booking
insert into app_private.bookings (id, reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
    offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
  values ('00000000-0000-4000-8000-000000000060', 'WB-GUEST001', '00000000-0000-4000-8000-000000000050',
    '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030',
    '00000000-0000-4000-8000-000000000001', '2027-02-14', 'wedding', 1, '{"title":"Full day"}',
    '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1400000, now() + interval '15 minutes');

select throws_ok(
  $$insert into app_private.bookings (reference, guest_id, worker_id, offer_id, event_city_id, event_date, event_type,
      offer_version, offer_snapshot, policy_id, total_minor, advance_minor, balance_minor, hold_expires_at)
    values ('WB-GUEST002', '00000000-0000-4000-8000-000000000050',
      '00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030',
      '00000000-0000-4000-8000-000000000001', '2027-03-01', 'wedding', 1, '{}',
      '00000000-0000-4000-8000-000000000040', 2000000, 600000, 1400000, now() + interval '15 minutes')$$,
  '23505', null, 'one guest principal owns at most one booking'
);

select throws_ok(
  $$update app_private.bookings set worker_id = '00000000-0000-4000-8000-000000000021'
    where id = '00000000-0000-4000-8000-000000000060'$$,
  'P0001', 'booking owner, worker, date and quote are immutable', 'booking worker cannot be changed'
);
select throws_ok(
  $$update app_private.bookings set total_minor = 1 where id = '00000000-0000-4000-8000-000000000060'$$,
  'P0001', null, 'booking quote cannot be changed'
);

-- Worker/date slots
select throws_ok(
  $$insert into app_private.worker_day_slots (worker_id, event_date, kind)
    values ('00000000-0000-4000-8000-000000000020', '2027-02-14', 'held')$$,
  '23514', null, 'held slot needs booking and expiry'
);
select throws_ok(
  $$insert into app_private.worker_day_slots (worker_id, event_date, kind, booking_id)
    values ('00000000-0000-4000-8000-000000000021', '2027-02-14', 'reserved',
            '00000000-0000-4000-8000-000000000060')$$,
  '23503', null, 'slot cannot point at a booking for another worker'
);
select lives_ok(
  $$insert into app_private.worker_day_slots (worker_id, event_date, kind, booking_id, hold_expires_at)
    values ('00000000-0000-4000-8000-000000000020', '2027-02-14', 'held',
            '00000000-0000-4000-8000-000000000060', now() + interval '15 minutes')$$,
  'held slot for its own booking is accepted'
);
select throws_ok(
  $$insert into app_private.worker_day_slots (worker_id, event_date, kind)
    values ('00000000-0000-4000-8000-000000000020', '2027-02-14', 'open')$$,
  '23505', null, 'exactly one slot row per worker/date'
);
select lives_ok(
  $$insert into app_private.worker_day_slots (worker_id, event_date, kind)
    values ('00000000-0000-4000-8000-000000000021', '2027-02-14', 'open')$$,
  'a different worker on the same date is independent'
);
-- Guest grants
select throws_ok(
  $$insert into app_private.guest_grants (guest_id, booking_id, scope, token_digest, expires_at, verified_at)
    values ('00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000060', 'booking',
            repeat('a', 64), now() + interval '1 hour', now())$$,
  '23503', null, 'guest B cannot hold a booking grant for guest A booking'
);
select throws_ok(
  $$insert into app_private.guest_grants (guest_id, scope, token_digest, expires_at, verified_at)
    values ('00000000-0000-4000-8000-000000000050', 'booking', repeat('b', 64), now() + interval '1 hour', now())$$,
  '23514', null, 'booking-scope grant requires a booking'
);

-- Payments
insert into app_private.payment_attempts (id, booking_id, provider, environment, merchant_tran_id, expected_minor)
  values ('00000000-0000-4000-8000-000000000070', '00000000-0000-4000-8000-000000000060', 'fake', 'sandbox', 'TRAN-1', 600000);
select throws_ok(
  $$insert into app_private.payment_attempts (booking_id, provider, environment, merchant_tran_id, expected_minor)
    values ('00000000-0000-4000-8000-000000000060', 'fake', 'sandbox', 'TRAN-2', 600000)$$,
  '23505', null, 'only one unresolved payment attempt per booking'
);
select throws_ok(
  $$update app_private.payment_attempts set status = 'validated' where id = '00000000-0000-4000-8000-000000000070'$$,
  '23514', null, 'validated attempt requires verification evidence'
);
update app_private.payment_attempts
  set status = 'validated', verified_at = now(), provider_validation_id = 'VAL-1', captured_minor = 600000
  where id = '00000000-0000-4000-8000-000000000070';
select throws_ok(
  $$update app_private.payment_attempts set status = 'failed' where id = '00000000-0000-4000-8000-000000000070'$$,
  'P0001', 'validated payment attempt cannot regress', 'validated attempt never regresses'
);

insert into app_private.payment_events (attempt_id, event_key, source, kind, outcome)
  values ('00000000-0000-4000-8000-000000000070', 'ipn-1', 'ipn', 'validation', 'valid');
select throws_ok(
  $$update app_private.payment_events set outcome = 'changed'$$,
  'P0001', null, 'payment events are append-only'
);

-- Reconciliation: null-safe single open case
insert into app_private.reconciliation_cases (booking_id, reason_code)
  values ('00000000-0000-4000-8000-000000000060', 'worker_unavailable');
select throws_ok(
  $$insert into app_private.reconciliation_cases (booking_id, reason_code)
    values ('00000000-0000-4000-8000-000000000060', 'worker_unavailable')$$,
  '23505', null, 'one open case per booking/attempt/reason, including null attempt'
);

-- Audit
select throws_ok(
  $$insert into app_private.audit_events (actor_kind, action, target_type, correlation_id)
    values ('account', 'test', 'booking', gen_random_uuid())$$,
  '23514', null, 'account audit event requires an account'
);
insert into app_private.audit_events (actor_kind, action, target_type, correlation_id)
  values ('system', 'test', 'booking', gen_random_uuid());
select throws_ok(
  $$delete from app_private.audit_events$$,
  'P0001', null, 'audit events are append-only'
);

select * from finish();
rollback;
