-- B07-04 (slice 3): customer profile (API-24/25).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;
create function pg_temp.ts() returns timestamptz language sql as $$
  select updated_at from app_private.customer_profiles where account_id = pg_temp.sid('account', 102)
$$;
create function pg_temp.upd(name text, phone text, clear boolean default false, at timestamptz default null) returns jsonb
language sql volatile as $$
  select app_api.customer_profile_update(pg_temp.sid('user', 102), coalesce(at, pg_temp.ts()), name, phone, clear)
$$;

select plan(16);

select ok(has_function_privilege('app_read', 'app_api.customer_profile_get(uuid)', 'execute'), 'app_read may read the profile');
select ok(not has_function_privilege('app_read', 'app_api.customer_profile_update(uuid,timestamptz,text,text,boolean)', 'execute'),
  'app_read may not update');
select ok(has_function_privilege('app_mutate', 'app_api.customer_profile_update(uuid,timestamptz,text,text,boolean)', 'execute'),
  'app_mutate may update');

select ok(app_api.customer_profile_get(pg_temp.sid('user', 102)) ? 'displayName', 'customer reads own profile');
select ok(not (app_api.customer_profile_get(pg_temp.sid('user', 102)) ?| array['accountId', 'authUserId', 'role']),
  'no internal ids or role');
select throws_ok(format('select app_api.customer_profile_get(%L)', pg_temp.sid('user', 101)), '42501', 'forbidden',
  'an admin has no customer profile here');
select throws_ok(format('select app_api.customer_profile_get(%L)', pg_temp.sid('user', 1)), '42501', 'forbidden',
  'a worker has no customer profile here');

select is(pg_temp.upd('  Demo Customer Renamed ', null) ->> 'displayName', 'Demo Customer Renamed', 'name updated (trimmed)');
select is(pg_temp.upd(null, '+8801000000099') ->> 'phone', '+8801000000099', 'phone set');
select is(pg_temp.upd(null, null, true) -> 'phone', 'null'::jsonb, 'phone cleared');
select is((select count(*)::int from app_private.audit_events where action = 'profile.update'
           and account_id = pg_temp.sid('account', 102)), 3, 'one audit row per real change');
select is((select redacted_meta::text from app_private.audit_events where action = 'profile.update' order by occurred_at desc, id desc limit 1)
            !~ '8801000000099', true, 'audit carries field names, not values');
select throws_ok($$ select pg_temp.upd(null, '01-234', false) $$, '22023', 'invalid input', 'bad phone refused');
select throws_ok($$ select pg_temp.upd(repeat('x', 101), null) $$, '22023', 'invalid input', 'long name refused');
select throws_ok($$ select pg_temp.upd(null, null, false) $$, '22023', 'invalid input', 'empty change refused');
select throws_ok($$ select pg_temp.upd('Other', null, false, '2000-01-01T00:00:00Z') $$, 'WB409', 'profile changed',
  'stale updatedAt refused');

select * from finish();
rollback;
