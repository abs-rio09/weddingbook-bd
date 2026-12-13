-- B07-04 (slice 3): customer profile (API-24 read, API-25 update displayName/phone).
-- Owner wb_identity_owner (identity domain). Only the active customer bound to the
-- verified auth subject; email stays with the auth provider (verified workflow).
-- Optimistic concurrency: the client sends the updatedAt it read; a stale value -> WB409.

grant create on schema app_private, app_api to wb_identity_owner;

grant select (display_name, phone, updated_at), update (display_name, phone)
  on app_private.customer_profiles to wb_identity_owner;
grant insert (reason_code) on app_private.audit_events to wb_identity_owner;
create policy identity_profile_update on app_private.customer_profiles for update to wb_identity_owner
  using (true) with check (true);

create function app_private.customer_account(p_auth_user_id uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select a.id from app_private.accounts a
  where a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active'
$$;

create function app_api.customer_profile_get(p_auth_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_account uuid := app_private.customer_account(p_auth_user_id);
  r jsonb;
begin
  if v_account is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select pg_catalog.jsonb_build_object('displayName', p.display_name, 'phone', p.phone, 'updatedAt', p.updated_at)
    into r from app_private.customer_profiles p where p.account_id = v_account;
  if r is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  return r;
end;
$$;

-- Null argument = keep the field; p_clear_phone removes the phone.
create function app_api.customer_profile_update(p_auth_user_id uuid, p_expected_updated_at timestamptz,
                                                p_display_name text, p_phone text, p_clear_phone boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_account uuid;
  p record;
  v_name text := pg_catalog.btrim(p_display_name);
  v_phone text := pg_catalog.btrim(p_phone);
  v_fields text[] := '{}';
begin
  if p_expected_updated_at is null or (v_name is null and v_phone is null and not coalesce(p_clear_phone, false))
     or (v_phone is not null and coalesce(p_clear_phone, false))
     or (v_name is not null and pg_catalog.char_length(v_name) not between 1 and 100)
     or (v_phone is not null and v_phone !~ '^\+?[0-9]{6,15}$') then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select a.id into v_account from app_private.accounts a
    where a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active';
  if v_account is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select cp.display_name, cp.phone, cp.updated_at into p
    from app_private.customer_profiles cp where cp.account_id = v_account for update;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p.updated_at <> p_expected_updated_at then
    raise exception 'profile changed' using errcode = 'WB409';
  end if;
  if v_name is not null and v_name <> p.display_name then v_fields := pg_catalog.array_append(v_fields, 'displayName'); end if;
  if (v_phone is not null and v_phone is distinct from p.phone) or (p_clear_phone and p.phone is not null) then
    v_fields := pg_catalog.array_append(v_fields, 'phone');
  end if;
  if pg_catalog.cardinality(v_fields) > 0 then
    update app_private.customer_profiles
      set display_name = coalesce(v_name, display_name),
          phone = case when p_clear_phone then null else coalesce(v_phone, phone) end
      where account_id = v_account;
    insert into app_private.audit_events (actor_kind, account_id, action, target_type, target_id, reason_code,
        correlation_id, redacted_meta)
      values ('account', v_account, 'profile.update', 'customer_profile', v_account, 'self_service',
        pg_catalog.gen_random_uuid(), pg_catalog.jsonb_build_object('fields', pg_catalog.to_jsonb(v_fields)));
  end if;
  return app_api.customer_profile_get(p_auth_user_id);
end;
$$;

alter function app_private.customer_account(uuid) owner to wb_identity_owner;
alter function app_api.customer_profile_get(uuid) owner to wb_identity_owner;
alter function app_api.customer_profile_update(uuid, timestamptz, text, text, boolean) owner to wb_identity_owner;
revoke create on schema app_private, app_api from wb_identity_owner;

revoke all on function app_private.customer_account(uuid), app_api.customer_profile_get(uuid),
  app_api.customer_profile_update(uuid, timestamptz, text, text, boolean) from public, anon, authenticated, service_role;
grant execute on function app_api.customer_profile_get(uuid) to app_read;
grant execute on function app_api.customer_profile_update(uuid, timestamptz, text, text, boolean) to app_mutate;
