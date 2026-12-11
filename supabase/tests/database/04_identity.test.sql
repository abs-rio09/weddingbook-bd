-- B06-04: identity routines, role immutability, last admin, invite binding.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;

-- Fresh provider identities for this test (fictional).
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
select pg_temp.sid('test-user', n), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       format('t%s@example.invalid', n), now(), now()
from generate_series(1, 4) n;

select plan(22);

-- Execution boundary
select ok(has_function_privilege('app_read', 'app_api.resolve_actor(uuid)', 'execute'), 'app_read may resolve actors');
select ok(not has_function_privilege('app_read', 'app_api.register_customer(uuid,text)', 'execute'), 'app_read may not register');
select ok(has_function_privilege('app_mutate', 'app_api.register_customer(uuid,text)', 'execute'), 'app_mutate may register');
select ok(not has_function_privilege('anon', 'app_api.accept_worker_invite(uuid,text)', 'execute'), 'anon may not accept invites');
select ok(not has_function_privilege('authenticated', 'app_api.resolve_actor(uuid)', 'execute'), 'authenticated may not resolve actors');

-- resolve_actor
select is(app_api.resolve_actor(pg_temp.sid('user', 101)) ->> 'role', 'admin', 'admin fixture resolves to admin from the DB');
select is(app_api.resolve_actor(pg_temp.sid('test-user', 1)), null, 'unbound identity resolves to null');

-- register_customer
select is(app_api.register_customer(pg_temp.sid('test-user', 1), ' Test Customer ') ->> 'created', 'true',
  'new identity becomes a customer');
select is(app_api.resolve_actor(pg_temp.sid('test-user', 1)) ->> 'role', 'customer', 'registered role is customer');
select is(app_api.register_customer(pg_temp.sid('test-user', 1), 'Again') ->> 'created', 'false', 'registration is idempotent');
select is(app_api.register_customer(pg_temp.sid('user', 101), 'Sneaky') ->> 'role', 'admin',
  'registering an admin identity never changes its role');
select throws_ok($$select app_api.register_customer(pg_temp.sid('test-user', 2), '   ')$$, '22023', null,
  'blank display name is rejected');

-- Policies: identity owner cannot mint privileged accounts
grant usage on schema extensions to wb_identity_owner;  -- test-only, rolled back
set local role wb_identity_owner;
select throws_ok(
  format($$insert into app_private.accounts (auth_user_id, role, status) values (%L, 'admin', 'active')$$,
         pg_temp.sid('test-user', 2)),
  '42501', null, 'routine owner cannot insert an admin account'
);
reset role;

-- Role immutability and last active admin
select throws_ok(
  format($$update app_private.accounts set role = 'admin' where id = %L$$, pg_temp.sid('account', 102)),
  'P0001', 'account role is immutable', 'customer cannot be promoted by update'
);
select throws_ok(
  format($$update app_private.accounts set status = 'suspended' where id = %L$$, pg_temp.sid('account', 101)),
  'P0001', 'cannot deactivate the last active admin', 'sole admin cannot be suspended'
);
insert into app_private.accounts (auth_user_id, role, status) values (pg_temp.sid('test-user', 3), 'admin', 'active');
select lives_ok(
  format($$update app_private.accounts set status = 'suspended' where id = %L$$, pg_temp.sid('account', 101)),
  'an admin can be suspended while another admin is active'
);

-- Worker invite acceptance
select throws_ok(
  format($$select app_api.accept_worker_invite(%L, 'wrong-digest')$$, pg_temp.sid('test-user', 4)),
  '22023', 'invalid invite', 'wrong invite nonce is rejected'
);
select throws_ok(
  format($$select app_api.accept_worker_invite(%L, %L)$$, pg_temp.sid('test-user', 1),
         encode(extensions.digest('local-fixture-invite-103', 'sha256'), 'hex')),
  '22023', 'invalid invite', 'identity that already owns an account cannot accept an invite'
);
select is(
  app_api.accept_worker_invite(pg_temp.sid('test-user', 4), encode(extensions.digest('local-fixture-invite-103', 'sha256'), 'hex'))
    ->> 'accountId',
  pg_temp.sid('account', 103)::text, 'correct nonce binds the exact invited account'
);
select is(app_api.resolve_actor(pg_temp.sid('test-user', 4)) ->> 'role', 'worker', 'accepted identity is an active worker');
select throws_ok(
  format($$select app_api.accept_worker_invite(%L, %L)$$, pg_temp.sid('test-user', 2),
         encode(extensions.digest('local-fixture-invite-103', 'sha256'), 'hex')),
  '22023', 'invalid invite', 'an invite cannot be accepted twice'
);
select is(
  (select count(*)::int from app_private.audit_events where action in ('customer.registered', 'worker.invite_accepted')),
  2, 'registration and invite acceptance are audited'
);

select * from finish();
rollback;
