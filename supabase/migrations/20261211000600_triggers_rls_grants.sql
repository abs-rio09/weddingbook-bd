-- B06-02 · 6/6 · Triggers, row level security and final privilege sweep.

-- updated_at on every table that has the column.
do $$
declare
  t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    where c.table_schema = 'app_private' and c.column_name = 'updated_at'
  loop
    execute format(
      'create trigger touch_updated_at before update on app_private.%I '
      'for each row execute function app_private.touch_updated_at()', t.table_name);
  end loop;
end
$$;

create trigger bookings_guard_immutable before update on app_private.bookings
  for each row execute function app_private.bookings_guard_immutable();
create trigger payment_attempts_guard before update on app_private.payment_attempts
  for each row execute function app_private.payment_attempts_guard();

-- Append-only evidence: audit, payment events and allocations.
create trigger audit_events_append_only before update or delete on app_private.audit_events
  for each row execute function app_private.reject_mutation();
create trigger payment_events_append_only before update or delete on app_private.payment_events
  for each row execute function app_private.reject_mutation();
create trigger payment_allocations_append_only before update or delete on app_private.payment_allocations
  for each row execute function app_private.reject_mutation();

-- Deny by default: RLS enabled and forced on every business table, with no
-- policies yet. Each later routine adds the narrowest policy for wb_routine_owner.
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'app_private' loop
    execute format('alter table app_private.%I enable row level security', t.tablename);
    execute format('alter table app_private.%I force row level security', t.tablename);
  end loop;
end
$$;

-- Final sweep: no Data API or runtime role holds any table, sequence or function privilege.
revoke all on all tables in schema app_private
  from public, anon, authenticated, service_role, app_read, app_mutate, app_payment, app_delivery, app_operator;
revoke all on all sequences in schema app_private
  from public, anon, authenticated, service_role, app_read, app_mutate, app_payment, app_delivery, app_operator;
revoke execute on all functions in schema app_private
  from public, anon, authenticated, service_role, app_read, app_mutate, app_payment, app_delivery, app_operator;
