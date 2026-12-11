-- B06-03 · Public catalog routines (API-01..04, API-63) with narrow RLS.
-- Routines are SECURITY DEFINER, owned by wb_routine_owner (NOLOGIN, NOBYPASSRLS),
-- and only app_read may execute them. RLS policies below limit the owner to
-- published rows; column grants limit it to public fields. Media is returned
-- as an object key; the server signs URLs (ACCESS.md, Storage).

grant wb_routine_owner to postgres;  -- lets the migration role assign ownership

-- Column-level read grants: public fields only.
grant select (id, slug, name_en, name_bn, active) on app_private.cities to wb_routine_owner;
grant select (id, slug, name_en, name_bn, active) on app_private.service_categories to wb_routine_owner;
grant select (id, role, status) on app_private.accounts to wb_routine_owner;
grant select (id, account_id, city_id, slug, display_name, bio, status, is_demo, created_at)
  on app_private.worker_profiles to wb_routine_owner;
grant select (worker_id, category_id, active) on app_private.worker_categories to wb_routine_owner;
grant select (id, worker_id, category_id, title, description, inclusions, exclusions, duration_text,
  capacity, price_minor, currency, version, active) on app_private.service_offers to wb_routine_owner;
grant select (id, worker_id, object_key, alt_text, sort_order, status) on app_private.worker_media to wb_routine_owner;
grant select (worker_id, event_date, kind, hold_expires_at) on app_private.worker_day_slots to wb_routine_owner;
grant select (id, worker_id, status) on app_private.bookings to wb_routine_owner;
grant select (id, booking_id, rating, comment, status, created_at) on app_private.reviews to wb_routine_owner;

grant execute on function app_private.advance_minor(bigint, integer) to wb_routine_owner;

-- Row policies: only what a public visitor may ever see.
create policy catalog_read on app_private.cities for select to wb_routine_owner using (active);
create policy catalog_read on app_private.service_categories for select to wb_routine_owner using (active);
create policy catalog_read on app_private.accounts for select to wb_routine_owner
  using (role = 'worker' and status = 'active');
create policy catalog_read on app_private.worker_profiles for select to wb_routine_owner using (status = 'approved');
create policy catalog_read on app_private.worker_categories for select to wb_routine_owner using (active);
create policy catalog_read on app_private.service_offers for select to wb_routine_owner using (active);
create policy catalog_read on app_private.worker_media for select to wb_routine_owner using (status = 'approved');
create policy catalog_read on app_private.worker_day_slots for select to wb_routine_owner using (true);
create policy catalog_read on app_private.bookings for select to wb_routine_owner using (status = 'completed');
create policy catalog_read on app_private.reviews for select to wb_routine_owner using (status = 'published');

-- Published workers: approved profile, active worker account, active city.
create function app_api.published_workers()
returns table (worker_id uuid, city_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select w.id, w.city_id
  from app_private.worker_profiles w
  join app_private.accounts a on a.id = w.account_id
  join app_private.cities c on c.id = w.city_id
$$;

-- Eligible offers: active offer, active qualification, active category, published worker.
create function app_api.eligible_offers()
returns table (offer_id uuid, worker_id uuid, category_id uuid, price_minor bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.worker_id, o.category_id, o.price_minor
  from app_private.service_offers o
  join app_private.worker_categories wc on wc.worker_id = o.worker_id and wc.category_id = o.category_id
  join app_private.service_categories sc on sc.id = o.category_id
  join app_api.published_workers() pw on pw.worker_id = o.worker_id
$$;

create function app_api.label(p_id uuid, p_slug text, p_name text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object('id', p_id, 'slug', p_slug, 'name', p_name);
$$;

-- Worker card / detail projection (explicit allowlist; never a table row).
create function app_api.worker_projection(p_worker_id uuid, p_detail boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with w as (
    select w.id, w.slug, w.display_name, w.bio, w.is_demo, c.id as city_id, c.slug as city_slug, c.name_en as city_name
    from app_private.worker_profiles w
    join app_api.published_workers() pw on pw.worker_id = w.id
    join app_private.cities c on c.id = w.city_id
    where w.id = p_worker_id
  ),
  offers as (
    select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id', o.id, 'workerId', o.worker_id, 'categoryId', o.category_id, 'title', o.title,
      'description', o.description, 'inclusions', o.inclusions, 'exclusions', o.exclusions,
      'priceMinor', o.price_minor::text, 'currency', o.currency, 'version', o.version,
      'capacity', o.capacity, 'durationText', o.duration_text, 'active', o.active,
      'estimatedAdvanceMinor', app_private.advance_minor(o.price_minor)::text
    ) order by o.price_minor, o.id) as list
    from app_private.service_offers o
    join app_api.eligible_offers() e on e.offer_id = o.id
    where o.worker_id = p_worker_id
  ),
  skills as (
    select pg_catalog.jsonb_agg(app_api.label(sc.id, sc.slug, sc.name_en) order by sc.slug) as list
    from app_private.worker_categories wc
    join app_private.service_categories sc on sc.id = wc.category_id
    where wc.worker_id = p_worker_id
  ),
  media as (
    select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id', m.id, 'objectKey', m.object_key, 'altText', m.alt_text, 'sortOrder', m.sort_order
    ) order by m.sort_order, m.id) as list
    from app_private.worker_media m
    where m.worker_id = p_worker_id
  ),
  rating as (
    select pg_catalog.round(pg_catalog.avg(r.rating), 2) as avg_rating, pg_catalog.count(*)::int as n
    from app_private.reviews r
    join app_private.bookings b on b.id = r.booking_id
    where b.worker_id = p_worker_id
  )
  select pg_catalog.jsonb_build_object(
      'id', w.id, 'slug', w.slug, 'displayName', w.display_name,
      'city', app_api.label(w.city_id, w.city_slug, w.city_name),
      'skills', coalesce(skills.list, '[]'),
      'image', media.list -> 0,
      'offers', coalesce(offers.list, '[]'),
      'rating', rating.avg_rating,
      'reviewCount', rating.n,
      'isDemo', w.is_demo
    ) || case when p_detail
      then pg_catalog.jsonb_build_object('bio', w.bio, 'media', coalesce(media.list, '[]'))
      else '{}'::jsonb end
  from w, offers, skills, media, rating;
$$;

-- API-01: active categories and cities, narrowed by the other filter when given.
create function app_api.api_01_list_services(p_city text default null, p_category text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'categories', coalesce((
      select pg_catalog.jsonb_agg(app_api.label(sc.id, sc.slug, sc.name_en) order by sc.name_en, sc.id)
      from app_private.service_categories sc
      where exists (
        select 1 from app_api.eligible_offers() e
        join app_private.cities c on c.id = (select pw.city_id from app_api.published_workers() pw where pw.worker_id = e.worker_id)
        where e.category_id = sc.id and (p_city is null or c.slug = p_city)
      )
    ), '[]'),
    'cities', coalesce((
      select pg_catalog.jsonb_agg(app_api.label(c.id, c.slug, c.name_en) order by c.name_en, c.id)
      from app_private.cities c
      where exists (
        select 1 from app_api.eligible_offers() e
        join app_api.published_workers() pw on pw.worker_id = e.worker_id
        join app_private.service_categories sc on sc.id = e.category_id
        where pw.city_id = c.id and (p_category is null or sc.slug = p_category)
      )
    ), '[]')
  );
$$;

-- API-02: published worker cards with filters, deterministic sort and offset cursor.
-- The cursor is bound to a digest of the filters so it cannot be replayed on other filters.
create function app_api.api_02_list_workers(
  p_city text default null,
  p_category text default null,
  p_date date default null,
  p_max_price_minor bigint default null,
  p_sort text default 'recommended',
  p_cursor text default null,
  p_limit integer default 20
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (pg_catalog.now() at time zone 'Asia/Dhaka')::date;
  v_filter text := pg_catalog.md5(pg_catalog.concat_ws('|', p_city, p_category, p_date, p_max_price_minor, p_sort));
  v_offset integer := 0;
  v_cursor jsonb;
  v_items jsonb;
  v_ids uuid[];
  v_total integer;
begin
  if p_sort not in ('recommended', 'price_asc', 'price_desc', 'rating_desc') then
    raise exception 'invalid sort' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  if p_date is not null and p_date < v_today then
    raise exception 'date is in the past' using errcode = '22023';
  end if;
  if p_max_price_minor is not null and p_max_price_minor < 0 then
    raise exception 'invalid maxPriceMinor' using errcode = '22023';
  end if;
  if p_cursor is not null then
    begin
      v_cursor := pg_catalog.convert_from(pg_catalog.decode(
        pg_catalog.rpad(pg_catalog.translate(p_cursor, '-_', '+/'),
                        ((pg_catalog.length(p_cursor) + 3) / 4) * 4, '='), 'base64'), 'UTF8')::jsonb;
      v_offset := (v_cursor ->> 'o')::integer;
    exception when others then
      raise exception 'invalid cursor' using errcode = '22023';
    end;
    if v_cursor ->> 'f' is distinct from v_filter or v_offset is null or v_offset < 0 or v_offset > 100000 then
      raise exception 'invalid cursor' using errcode = '22023';
    end if;
  end if;

  with matches as (
    select pw.worker_id,
           pg_catalog.min(e.price_minor) as min_price,
           (select pg_catalog.avg(r.rating) from app_private.reviews r
              join app_private.bookings b on b.id = r.booking_id where b.worker_id = pw.worker_id) as avg_rating
    from app_api.published_workers() pw
    join app_private.cities c on c.id = pw.city_id
    join app_api.eligible_offers() e on e.worker_id = pw.worker_id
    join app_private.service_categories sc on sc.id = e.category_id
    where (p_city is null or c.slug = p_city)
      and (p_category is null or sc.slug = p_category)
      and (p_max_price_minor is null or e.price_minor <= p_max_price_minor)
      -- Advisory availability: blocked, reserved or a live hold makes the date unavailable.
      and (p_date is null or not exists (
        select 1 from app_private.worker_day_slots s
        where s.worker_id = pw.worker_id and s.event_date = p_date
          and (s.kind in ('blocked', 'reserved') or (s.kind = 'held' and s.hold_expires_at > pg_catalog.now()))
      ))
    group by pw.worker_id
  )
  select pg_catalog.array_agg(m.worker_id order by
           case when p_sort = 'price_asc' then m.min_price end asc nulls last,
           case when p_sort = 'price_desc' then m.min_price end desc nulls last,
           case when p_sort = 'rating_desc' then m.avg_rating end desc nulls last,
           w.created_at, w.id)
    into v_ids
  from matches m
  join app_private.worker_profiles w on w.id = m.worker_id;

  v_total := coalesce(pg_catalog.cardinality(v_ids), 0);

  -- Arrays are 1-based: page covers positions offset+1 .. offset+limit.
  select pg_catalog.jsonb_agg(app_api.worker_projection(v_ids[i], false) order by i)
    into v_items
  from pg_catalog.generate_series(v_offset + 1, least(v_offset + p_limit, v_total)) as i;

  return pg_catalog.jsonb_build_object(
    'items', coalesce(v_items, '[]'),
    'nextCursor', case when v_total > v_offset + p_limit then
      pg_catalog.translate(pg_catalog.encode(pg_catalog.convert_to(
        pg_catalog.jsonb_build_object('v', 1, 'o', v_offset + p_limit, 'f', v_filter)::text, 'UTF8'), 'base64'),
        E'+/=\n', '-_')
      else null end
  );
end;
$$;

-- API-03: public worker detail by slug (null when not published).
create function app_api.api_03_worker_detail(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select app_api.worker_projection(w.id, true)
  from app_private.worker_profiles w
  join app_api.published_workers() pw on pw.worker_id = w.id
  where w.slug = p_slug;
$$;

-- API-04: advisory availability, date + boolean only, max 90 days.
create function app_api.api_04_worker_availability(p_worker_id uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from >= 90 then
    raise exception 'invalid date range' using errcode = '22023';
  end if;
  if not exists (select 1 from app_api.published_workers() pw where pw.worker_id = p_worker_id) then
    return null;
  end if;
  return pg_catalog.jsonb_build_object('dates', (
    select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'date', d::date,
      'available', d::date >= (pg_catalog.now() at time zone 'Asia/Dhaka')::date and not exists (
        select 1 from app_private.worker_day_slots s
        where s.worker_id = p_worker_id and s.event_date = d::date
          and (s.kind in ('blocked', 'reserved') or (s.kind = 'held' and s.hold_expires_at > pg_catalog.now()))
      )
    ) order by d)
    from pg_catalog.generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as d
  ));
end;
$$;

-- API-63: published reviews for a published worker; no reviewer identity.
create function app_api.api_63_worker_reviews(p_worker_id uuid, p_cursor text default null, p_limit integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_offset integer := 0;
  v_items jsonb;
  v_total integer;
begin
  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  if p_cursor is not null then
    if p_cursor !~ '^[0-9]{1,6}$' then
      raise exception 'invalid cursor' using errcode = '22023';
    end if;
    v_offset := p_cursor::integer;
  end if;
  if not exists (select 1 from app_api.published_workers() pw where pw.worker_id = p_worker_id) then
    return null;
  end if;

  select pg_catalog.count(*) into v_total
  from app_private.reviews r join app_private.bookings b on b.id = r.booking_id
  where b.worker_id = p_worker_id;

  select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id', x.id, 'rating', x.rating, 'comment', x.comment, 'createdAt', x.created_at) order by x.created_at desc, x.id)
    into v_items
  from (
    select r.id, r.rating, r.comment, r.created_at
    from app_private.reviews r join app_private.bookings b on b.id = r.booking_id
    where b.worker_id = p_worker_id
    order by r.created_at desc, r.id
    offset v_offset limit p_limit
  ) x;

  return pg_catalog.jsonb_build_object(
    'items', coalesce(v_items, '[]'),
    'nextCursor', case when v_total > v_offset + p_limit then (v_offset + p_limit)::text else null end
  );
end;
$$;

-- Ownership and execution: only app_read may call the public entry points.
-- ALTER OWNER needs CREATE on the schema for the new owner; granted only for this step.
grant create on schema app_api to wb_routine_owner;
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app_api'
  loop
    execute format('alter function %s owner to wb_routine_owner', f.sig);
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f.sig);
  end loop;
end
$$;
revoke create on schema app_api from wb_routine_owner;

grant execute on function
  app_api.api_01_list_services(text, text),
  app_api.api_02_list_workers(text, text, date, bigint, text, text, integer),
  app_api.api_03_worker_detail(text),
  app_api.api_04_worker_availability(uuid, date, date),
  app_api.api_63_worker_reviews(uuid, text, integer)
  to app_read;

