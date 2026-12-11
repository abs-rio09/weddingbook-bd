-- B06-04 · Account identity routines and guards (docs/data/IDENTITY.md).
-- Role always comes from app_private.accounts, never from JWT/user metadata.
-- Routines run as wb_identity_owner (NOLOGIN, NOBYPASSRLS) with narrow policies.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'wb_identity_owner') then
    create role wb_identity_owner nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
  end if;
end
$$;
grant wb_identity_owner to postgres;
grant usage on schema app_private, app_api to wb_identity_owner;

-- Account invariants enforced for every writer, including operators.
create function app_private.accounts_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_other_admins integer;
begin
  if new.role is distinct from old.role then
    raise exception 'account role is immutable' using errcode = 'P0001';
  end if;
  if new.auth_user_id is distinct from old.auth_user_id and old.auth_user_id is not null then
    raise exception 'bound auth identity cannot be replaced' using errcode = 'P0001';
  end if;
  -- Never leave the platform without an active admin (serialized by advisory lock).
  if old.role = 'admin' and old.status = 'active' and new.status <> 'active' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('wb:last-admin'));
    select pg_catalog.count(*) into v_other_admins
    from app_private.accounts
    where role = 'admin' and status = 'active' and id <> old.id;
    if v_other_admins = 0 then
      raise exception 'cannot deactivate the last active admin' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function app_private.accounts_guard() from public, anon, authenticated, service_role;

create trigger accounts_guard before update on app_private.accounts
  for each row execute function app_private.accounts_guard();

-- Narrow grants and policies for the identity routine owner.
grant select (id, auth_user_id, role, status, invite_nonce_digest, invite_expires_at, version)
  on app_private.accounts to wb_identity_owner;
grant insert (auth_user_id, role, status, email_verified_at) on app_private.accounts to wb_identity_owner;
grant update (auth_user_id, status, email_verified_at, invite_nonce_digest, invite_expires_at, version)
  on app_private.accounts to wb_identity_owner;
grant select (account_id), insert (account_id, display_name) on app_private.customer_profiles to wb_identity_owner;
grant insert (actor_kind, account_id, action, target_type, target_id, correlation_id, redacted_meta)
  on app_private.audit_events to wb_identity_owner;

create policy identity_read on app_private.accounts for select to wb_identity_owner using (true);
-- Self-registration can only ever create an active customer bound to an identity.
create policy identity_register on app_private.accounts for insert to wb_identity_owner
  with check (role = 'customer' and status = 'active' and auth_user_id is not null);
-- Invite acceptance: invited worker -> active worker, nothing else.
create policy identity_accept_invite on app_private.accounts for update to wb_identity_owner
  using (role = 'worker' and status = 'invited')
  with check (role = 'worker' and status = 'active' and auth_user_id is not null);
create policy identity_profile_read on app_private.customer_profiles for select to wb_identity_owner using (true);
create policy identity_profile_create on app_private.customer_profiles for insert to wb_identity_owner with check (true);
create policy identity_audit on app_private.audit_events for insert to wb_identity_owner
  with check (actor_kind = 'account' and account_id is not null);

-- Live actor lookup for a verified auth subject. Null when no account is bound.
create function app_api.resolve_actor(p_auth_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object('accountId', a.id, 'role', a.role, 'status', a.status)
  from app_private.accounts a
  where a.auth_user_id = p_auth_user_id;
$$;

-- Customer self-registration after the provider confirmed the email.
-- Idempotent; never changes an existing account (no role upgrade by email).
create function app_api.register_customer(p_auth_user_id uuid, p_display_name text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_role app_private.account_role;
  v_status app_private.account_status;
begin
  if p_auth_user_id is null then
    raise exception 'auth identity required' using errcode = '22023';
  end if;
  if p_display_name is null or pg_catalog.char_length(pg_catalog.btrim(p_display_name)) not between 1 and 100 then
    raise exception 'invalid display name' using errcode = '22023';
  end if;

  select id, role, status into v_id, v_role, v_status
  from app_private.accounts where auth_user_id = p_auth_user_id;
  if found then
    return pg_catalog.jsonb_build_object('accountId', v_id, 'role', v_role, 'status', v_status, 'created', false);
  end if;

  insert into app_private.accounts (auth_user_id, role, status, email_verified_at)
    values (p_auth_user_id, 'customer', 'active', pg_catalog.now())
    returning id into v_id;
  insert into app_private.customer_profiles (account_id, display_name)
    values (v_id, pg_catalog.btrim(p_display_name));
  insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, correlation_id)
    values ('account', v_id, 'customer.registered', 'account', v_id, pg_catalog.gen_random_uuid());

  return pg_catalog.jsonb_build_object('accountId', v_id, 'role', 'customer', 'status', 'active', 'created', true);
end;
$$;

-- Worker invite acceptance (API-70): binds the exact provider identity to the
-- outstanding invite whose nonce digest matches. Generic failure, no detail.
create function app_api.accept_worker_invite(p_auth_user_id uuid, p_invite_nonce_digest text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_auth_user_id is null or p_invite_nonce_digest is null then
    raise exception 'invalid invite' using errcode = '22023';
  end if;
  if exists (select 1 from app_private.accounts where auth_user_id = p_auth_user_id) then
    -- An identity that already owns an account needs explicit operator handling.
    raise exception 'invalid invite' using errcode = '22023';
  end if;

  select id into v_id
  from app_private.accounts
  where role = 'worker' and status = 'invited' and auth_user_id is null
    and invite_nonce_digest = p_invite_nonce_digest
    and invite_expires_at > pg_catalog.now()
  for update;
  if not found then
    raise exception 'invalid invite' using errcode = '22023';
  end if;

  update app_private.accounts
    set auth_user_id = p_auth_user_id, status = 'active', email_verified_at = pg_catalog.now(),
        invite_nonce_digest = null, invite_expires_at = null, version = version + 1
    where id = v_id;
  insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, correlation_id)
    values ('account', v_id, 'worker.invite_accepted', 'account', v_id, pg_catalog.gen_random_uuid());

  return pg_catalog.jsonb_build_object('accountId', v_id, 'role', 'worker', 'status', 'active');
end;
$$;

grant create on schema app_api to wb_identity_owner;
alter function app_api.resolve_actor(uuid) owner to wb_identity_owner;
alter function app_api.register_customer(uuid, text) owner to wb_identity_owner;
alter function app_api.accept_worker_invite(uuid, text) owner to wb_identity_owner;
revoke create on schema app_api from wb_identity_owner;

revoke all on function app_api.resolve_actor(uuid), app_api.register_customer(uuid, text),
  app_api.accept_worker_invite(uuid, text) from public, anon, authenticated, service_role;
grant execute on function app_api.resolve_actor(uuid) to app_read;
grant execute on function app_api.register_customer(uuid, text), app_api.accept_worker_invite(uuid, text) to app_mutate;
