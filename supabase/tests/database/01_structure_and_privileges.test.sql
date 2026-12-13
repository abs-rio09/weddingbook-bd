-- Schema shape and deny-by-default privileges (ACCESS.md policy tests).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(17);

select is(
  (select count(*)::int from pg_tables where schemaname = 'app_private'),
  27, 'app_private holds exactly the 27 designed tables'
);

select tables_are('app_private', array[
  'accounts', 'customer_profiles', 'cities', 'service_categories', 'worker_profiles',
  'worker_private', 'profile_submissions', 'worker_categories', 'service_offers',
  'worker_media', 'policy_versions', 'guest_principals', 'guest_challenges', 'guest_grants',
  'bookings', 'booking_contacts', 'worker_day_slots', 'idempotency_requests',
  'payment_attempts', 'payment_events', 'payment_allocations', 'payment_refunds',
  'reconciliation_cases', 'cancellation_requests', 'reviews', 'audit_events',
  'notification_outbox'
], 'table names match docs/data/SCHEMA.md');

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'app_private' and c.relkind = 'r' and not (c.relrowsecurity and c.relforcerowsecurity)),
  0, 'every app_private table has RLS enabled and forced'
);

select is(
  (select count(*)::int from pg_policies
   where schemaname = 'app_private'
     and not (roles = '{wb_routine_owner}' and cmd = 'SELECT')
     and not (roles = '{wb_identity_owner}'
              and tablename in ('accounts', 'customer_profiles', 'audit_events')
              and cmd in ('SELECT', 'INSERT', 'UPDATE'))
     and not (roles = '{wb_guest_owner}'
              and (tablename in ('guest_challenges', 'guest_principals', 'guest_grants')
                     and cmd in ('SELECT', 'INSERT', 'UPDATE')
                   or tablename = 'notification_outbox' and cmd = 'INSERT'
                   or tablename = 'bookings' and cmd = 'SELECT'))
     and not (roles = '{wb_delivery_owner}'
              and tablename in ('notification_outbox', 'guest_challenges')
              and cmd in ('SELECT', 'UPDATE'))
     and not (roles = '{wb_calendar_owner}'
              and (tablename in ('accounts', 'worker_profiles', 'worker_day_slots', 'bookings') and cmd in ('SELECT', 'UPDATE')
                   or tablename = 'worker_day_slots' and cmd = 'INSERT'
                   or tablename = 'audit_events' and cmd = 'INSERT'))
     and not (roles = '{wb_booking_owner}'
              and (tablename in ('accounts', 'worker_profiles', 'cities', 'service_categories', 'worker_categories',
                                 'service_offers', 'worker_day_slots', 'guest_grants', 'idempotency_requests')
                     and cmd in ('SELECT', 'UPDATE')
                   or tablename in ('policy_versions', 'guest_principals') and cmd = 'SELECT'
                   or tablename = 'bookings' and cmd in ('SELECT', 'INSERT', 'UPDATE')
                   or tablename in ('booking_contacts', 'cancellation_requests') and cmd in ('SELECT', 'INSERT')
                   or tablename in ('idempotency_requests', 'audit_events') and cmd = 'INSERT'))
     and not (roles = '{wb_payment_owner}'
              and (tablename in ('accounts', 'worker_profiles', 'guest_grants', 'worker_day_slots', 'bookings',
                                 'payment_attempts', 'reconciliation_cases') and cmd in ('SELECT', 'UPDATE')
                   or tablename = 'guest_principals' and cmd = 'SELECT'
                   or tablename in ('payment_attempts', 'payment_events', 'payment_allocations', 'payment_refunds',
                                    'reconciliation_cases') and cmd in ('SELECT', 'INSERT')
                   or tablename = 'audit_events' and cmd = 'INSERT'))),
  0, 'policies only for routine owners: catalog, identity, guest, delivery, calendar, booking, payment (never DELETE)'
);

-- Data API roles cannot even reach the schemas.
select ok(not has_schema_privilege('anon', 'app_private', 'usage'), 'anon has no usage on app_private');
select ok(not has_schema_privilege('authenticated', 'app_private', 'usage'), 'authenticated has no usage on app_private');
select ok(not has_schema_privilege('service_role', 'app_private', 'usage'), 'service_role has no usage on app_private');
select ok(not has_schema_privilege('anon', 'app_api', 'usage'), 'anon has no usage on app_api');
select ok(not has_schema_privilege('authenticated', 'app_api', 'usage'), 'authenticated has no usage on app_api');

-- No table grant to any API or runtime role.
select is(
  (select count(*)::int from information_schema.role_table_grants
   where table_schema = 'app_private'
     and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role',
                     'app_read', 'app_mutate', 'app_payment', 'app_delivery', 'app_operator', 'wb_routine_owner', 'wb_identity_owner',
                     'wb_guest_owner', 'wb_delivery_owner', 'wb_calendar_owner', 'wb_booking_owner', 'wb_payment_owner')),
  0, 'no table privileges for API, runtime or routine-owner roles'
);

-- No function executable by PUBLIC or API roles.
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('app_private', 'app_api')
     and (has_function_privilege('anon', p.oid, 'execute')
       or has_function_privilege('authenticated', p.oid, 'execute')
       or has_function_privilege('service_role', p.oid, 'execute'))),
  0, 'no app function executable by anon, authenticated or service_role'
);

-- Every app function pins search_path.
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('app_private', 'app_api')
     and not coalesce(p.proconfig @> array['search_path=""'], false)),
  0, 'every app function sets an empty search_path'
);

-- Runtime roles exist, cannot log in and cannot bypass RLS.
select is(
  (select count(*)::int from pg_roles
   where rolname in ('app_read', 'app_mutate', 'app_payment', 'app_delivery', 'app_operator',
                     'wb_routine_owner', 'wb_identity_owner', 'wb_guest_owner', 'wb_delivery_owner', 'wb_calendar_owner', 'wb_booking_owner', 'wb_payment_owner')
     and not rolcanlogin and not rolsuper and not rolbypassrls and not rolcreaterole),
  12, 'runtime roles are NOLOGIN, non-superuser, NOBYPASSRLS'
);

-- Exposed API schemas are untouched (business data never in public).
select is(
  (select count(*)::int from pg_tables where schemaname = 'public'),
  0, 'public schema holds no tables'
);

set local role anon;
select throws_ok('select 1 from app_private.bookings', '42501', null, 'anon cannot read bookings');
reset role;

set local role authenticated;
select throws_ok('select 1 from app_private.accounts', '42501', null, 'authenticated cannot read accounts');
reset role;

set local role service_role;
select throws_ok('select 1 from app_private.payment_attempts', '42501', null, 'service_role cannot read payment attempts');
reset role;

select * from finish();
rollback;
