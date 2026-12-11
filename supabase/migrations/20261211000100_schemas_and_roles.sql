-- B06-02 · 1/6 · Private schemas, runtime roles, deny-by-default privileges.
-- docs/data/ACCESS.md: business tables live in non-exposed app_private;
-- narrow routines (added from B06-03) live in non-exposed app_api.

create schema if not exists app_private;
create schema if not exists app_api;

comment on schema app_private is 'WeddingBook business tables. Not exposed to the Data API.';
comment on schema app_api is 'WeddingBook narrow server routines. Not exposed to the Data API.';

-- Nobody but the migration owner may use the schemas by default.
revoke all on schema app_private from public, anon, authenticated, service_role;
revoke all on schema app_api from public, anon, authenticated, service_role;

-- Objects created later by the migration role are never auto-granted.
alter default privileges in schema app_private revoke all on tables from public, anon, authenticated, service_role;
alter default privileges in schema app_private revoke all on sequences from public, anon, authenticated, service_role;
alter default privileges in schema app_private revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges in schema app_api revoke all on tables from public, anon, authenticated, service_role;
alter default privileges in schema app_api revoke execute on functions from public, anon, authenticated, service_role;

-- Runtime roles (ACCESS.md). NOLOGIN here: login credentials are provisioned
-- per environment by an operator, never in migrations or Git.
do $$
declare
  r text;
begin
  foreach r in array array[
    'app_read', 'app_mutate', 'app_payment', 'app_delivery', 'app_operator',
    -- NOLOGIN owner of future SECURITY DEFINER routines; no BYPASSRLS.
    'wb_routine_owner'
  ] loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls', r);
    end if;
  end loop;
end
$$;

-- Runtime roles may only look up routines in app_api; no table access at all.
grant usage on schema app_api to app_read, app_mutate, app_payment, app_delivery, app_operator;
grant usage on schema app_private, app_api to wb_routine_owner;
