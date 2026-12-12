-- B06-03: seed shape and public catalog projections (API-01..04, API-63).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

create function pg_temp.sid(kind text, n integer) returns uuid language sql immutable as $$
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;

select plan(27);

-- Seed: deterministic and fictional
select is((select count(*)::int from app_private.worker_profiles), 30, 'seed has 30 worker profiles');
select ok((select bool_and(is_demo) from app_private.worker_profiles), 'every seeded worker is marked demo');
select is(
  (select count(*)::int from auth.users where email not like '%@example.invalid'), 0,
  'seed auth users only use the reserved .invalid domain'
);
select is(
  (select id from app_private.worker_profiles where slug = 'ayaan-photography-1'),
  pg_temp.sid('worker', 1), 'seed IDs are deterministic'
);

-- Execution boundary
select ok(has_function_privilege('app_read', 'app_api.api_02_list_workers(text,text,date,bigint,text,text,integer)', 'execute'),
  'app_read may call API-02');
select ok(not has_function_privilege('anon', 'app_api.api_02_list_workers(text,text,date,bigint,text,text,integer)', 'execute'),
  'anon may not call API-02');
select ok(not has_function_privilege('app_read', 'app_api.worker_projection(uuid,boolean)', 'execute'),
  'app_read may not call internal helpers');
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'app_api' and pg_get_userbyid(p.proowner) not in ('wb_routine_owner', 'wb_identity_owner', 'wb_guest_owner', 'wb_delivery_owner', 'wb_calendar_owner', 'wb_booking_owner', 'wb_payment_owner')),
  0, 'every app_api routine is owned by a routine owner role'
);

grant app_read to postgres;  -- test-only grants, rolled back with the transaction
grant usage on schema extensions to app_read;
set local role app_read;

select throws_ok('select 1 from app_private.worker_profiles', '42501', null, 'app_read cannot read tables directly');

-- API-01
select is(jsonb_array_length(app_api.api_01_list_services() -> 'cities'), 4, 'inactive city is not listed');
select is(jsonb_array_length(app_api.api_01_list_services() -> 'categories'), 6, 'inactive category is not listed');

-- API-02: only published workers
select is(jsonb_array_length(app_api.api_02_list_workers(p_limit => 50) -> 'items'), 26,
  '26 published workers (pending, draft, suspended profile and suspended account hidden)');
select ok(
  not exists (
    select 1 from jsonb_array_elements(app_api.api_02_list_workers(p_limit => 50) -> 'items') w
    where w ->> 'slug' in ('jewel-makeup-27', 'anika-mehendi-28', 'babul-decoration-29', 'keya-catering-30')),
  'unpublished workers never appear'
);
select is(
  (select array_agg(k order by k) from jsonb_object_keys(app_api.api_02_list_workers(p_limit => 1) -> 'items' -> 0) k),
  array['city','displayName','id','image','isDemo','offers','rating','reviewCount','skills','slug'],
  'worker card exposes only the WorkerCard fields'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(app_api.api_02_list_workers(p_limit => 50) -> 'items') w,
                  jsonb_array_elements(w -> 'offers') o
    where o ->> 'title' = 'Retired package'),
  'inactive offers are never listed'
);
select ok(
  (select bool_and(w -> 'city' ->> 'slug' = 'dhaka')
   from jsonb_array_elements(app_api.api_02_list_workers(p_city => 'dhaka', p_limit => 50) -> 'items') w),
  'city filter returns only that city'
);
select ok(
  not exists (
    select 1 from jsonb_array_elements(app_api.api_02_list_workers(p_date => '2027-01-16', p_limit => 50) -> 'items') w
    where w ->> 'slug' = 'ayaan-photography-1'),
  'date filter excludes a blocked worker'
);
select ok(
  (select bool_and(min_price >= coalesce(prev, 0)) from (
     select min_price, lag(min_price) over (order by ord) prev from (
       select ord, (select min((o ->> 'priceMinor')::bigint) from jsonb_array_elements(w -> 'offers') o) min_price
       from jsonb_array_elements(app_api.api_02_list_workers(p_sort => 'price_asc', p_limit => 50) -> 'items')
            with ordinality as t(w, ord)) a) b),
  'price_asc is ordered by lowest offer price'
);

-- Cursor paging
select is(
  (select count(distinct w ->> 'id')::int from (
     select jsonb_array_elements(app_api.api_02_list_workers(p_limit => 20) -> 'items') w
     union all
     select jsonb_array_elements(app_api.api_02_list_workers(
       p_limit => 20, p_cursor => app_api.api_02_list_workers(p_limit => 20) ->> 'nextCursor') -> 'items')) x),
  26, 'two pages cover all 26 workers without overlap'
);
select is(app_api.api_02_list_workers(p_limit => 50) -> 'nextCursor', 'null'::jsonb, 'last page has null nextCursor');
select throws_ok(
  format('select app_api.api_02_list_workers(p_city => %L, p_limit => 20, p_cursor => %L)',
         'dhaka', app_api.api_02_list_workers(p_limit => 20) ->> 'nextCursor'),
  '22023', 'invalid cursor', 'cursor cannot be replayed with different filters'
);
select throws_ok($$select app_api.api_02_list_workers(p_cursor => 'not-a-cursor')$$, '22023', 'invalid cursor',
  'garbage cursor is rejected');
select throws_ok($$select app_api.api_02_list_workers(p_limit => 51)$$, '22023', null, 'limit above 50 is rejected');

-- API-03
select is(
  (select array_agg(k order by k) from jsonb_object_keys(app_api.api_03_worker_detail('ayaan-photography-1')) k),
  array['bio','city','displayName','id','image','isDemo','media','offers','rating','reviewCount','skills','slug'],
  'worker detail exposes only the WorkerPublic fields'
);
select is(app_api.api_03_worker_detail('jewel-makeup-27'), null, 'pending worker detail is not found');

-- API-04
select is(
  app_api.api_04_worker_availability(pg_temp.sid('worker', 1), '2027-01-16', '2027-01-17') -> 'dates',
  '[{"date":"2027-01-16","available":false},{"date":"2027-01-17","available":true}]'::jsonb,
  'availability is date + boolean only and reflects blocks'
);
select throws_ok(
  $$select app_api.api_04_worker_availability(pg_temp.sid('worker', 1), '2027-01-01', '2027-04-01')$$,
  '22023', null, 'availability range is capped at 90 days'
);

reset role;
select * from finish();
rollback;
