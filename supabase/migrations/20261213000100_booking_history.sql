-- B07-04 (slice): read-only booking history and detail (API-16, API-17).
-- Owner wb_booking_owner (no new role). Executed by app_read only. No writes, no locks.
-- A customer sees only their own bookings; a guest sees only the one booking its live
-- booking-scope grant is bound to. Everyone else gets a generic not found (P0002).
-- Contact fields leave the DB as ciphertext only; the server decrypts and masks them.

grant create on schema app_private, app_api to wb_booking_owner;

grant select (event_city_id, event_type, guest_count, offer_version, offer_snapshot, confirmed_at, cancelled_at,
              review_required, created_at)
  on app_private.bookings to wb_booking_owner;
grant select (booking_id, name_ciphertext, email_ciphertext, phone_ciphertext, key_version)
  on app_private.booking_contacts to wb_booking_owner;
grant select (slug, display_name) on app_private.worker_profiles to wb_booking_owner;
grant select (name_en, name_bn) on app_private.cities to wb_booking_owner;
create policy booking_read on app_private.booking_contacts for select to wb_booking_owner using (true);

-- Who may read a booking: its active customer (verified sub) or its guest (live
-- booking-scope grant for exactly this booking, live principal).
create function app_private.booking_reader(p_booking uuid, p_auth_user_id uuid, p_grant_digest text)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  b record;
begin
  select bk.customer_id, bk.guest_id into b from app_private.bookings bk where bk.id = p_booking;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p_auth_user_id is not null then
    if b.customer_id is null or not exists (
         select 1 from app_private.accounts a
         where a.id = b.customer_id and a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active') then
      raise exception 'not found' using errcode = 'P0002';  -- generic for others' bookings
    end if;
    return;
  end if;
  if p_grant_digest is null or b.guest_id is null or not exists (
       select 1 from app_private.guest_grants gg
       join app_private.guest_principals gp on gp.id = gg.guest_id and gp.revoked_at is null
       where gg.token_digest = p_grant_digest and gg.scope = 'booking' and gg.booking_id = p_booking
         and gg.guest_id = b.guest_id and gg.revoked_at is null and gg.expires_at > pg_catalog.now()) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

-- API-16: the active customer's own bookings, newest first, keyset cursor (createdAt, id).
create function app_api.booking_list(p_auth_user_id uuid, p_status text, p_after_created timestamptz, p_after_id uuid,
                                     p_limit integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_account uuid;
  v_items jsonb;
  v_count integer;
  v_last record;
begin
  if p_limit is null or p_limit < 1 or p_limit > 50 or (p_after_created is null) <> (p_after_id is null)
     or (p_status is not null and p_status not in
         ('pending_payment', 'confirmed', 'cancellation_requested', 'cancelled', 'expired', 'completed')) then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  select a.id into v_account from app_private.accounts a
    where a.auth_user_id = p_auth_user_id and a.role = 'customer' and a.status = 'active';
  if v_account is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  with page as (
    select bk.id, bk.reference, bk.status, bk.event_date, bk.offer_snapshot, bk.total_minor, bk.advance_minor,
           bk.currency, bk.hold_expires_at, bk.created_at, w.slug, w.display_name
    from app_private.bookings bk
    join app_private.worker_profiles w on w.id = bk.worker_id
    where bk.customer_id = v_account
      and (p_status is null or bk.status::text = p_status)
      and (p_after_created is null or (bk.created_at, bk.id) < (p_after_created, p_after_id))
    order by bk.created_at desc, bk.id desc
    limit p_limit + 1
  ), numbered as (
    select page.*, pg_catalog.row_number() over (order by created_at desc, id desc) as n from page
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
           'id', id, 'reference', reference, 'status', status, 'eventDate', event_date,
           'title', offer_snapshot ->> 'title', 'worker', pg_catalog.jsonb_build_object('slug', slug, 'displayName', display_name),
           'totalMinor', total_minor::text, 'advanceMinor', advance_minor::text, 'currency', currency,
           'holdExpiresAt', case when status = 'pending_payment' then hold_expires_at end, 'createdAt', created_at)
           order by created_at desc, id desc) filter (where n <= p_limit), '[]'::jsonb),
         pg_catalog.count(*)::integer
    into v_items, v_count from numbered;

  if v_count > p_limit then
    select (e ->> 'createdAt')::timestamptz as created_at, (e ->> 'id')::uuid as id into v_last
      from pg_catalog.jsonb_array_elements(v_items) with ordinality as t(e, i) order by i desc limit 1;
    return pg_catalog.jsonb_build_object('items', v_items,
      'nextCursor', pg_catalog.jsonb_build_object('createdAt', v_last.created_at, 'id', v_last.id));
  end if;
  return pg_catalog.jsonb_build_object('items', v_items, 'nextCursor', null);
end;
$$;

-- API-17: one authorized booking. Contact stays ciphertext (masked by the server).
-- allowedActions lists only what exists today; cancellation arrives with API-18.
create function app_api.booking_detail(p_booking uuid, p_auth_user_id uuid, p_grant_digest text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if p_booking is null or (p_auth_user_id is null) = (p_grant_digest is null) then
    raise exception 'invalid input' using errcode = '22023';
  end if;
  perform app_private.booking_reader(p_booking, p_auth_user_id, p_grant_digest);
  select pg_catalog.jsonb_build_object(
      'id', bk.id, 'reference', bk.reference, 'status', bk.status, 'eventDate', bk.event_date,
      'eventType', bk.event_type, 'guestCount', bk.guest_count,
      'eventCity', pg_catalog.jsonb_build_object('id', c.id, 'nameEn', c.name_en, 'nameBn', c.name_bn),
      'worker', pg_catalog.jsonb_build_object('id', w.id, 'slug', w.slug, 'displayName', w.display_name),
      'offer', bk.offer_snapshot || pg_catalog.jsonb_build_object('version', bk.offer_version),
      'amounts', pg_catalog.jsonb_build_object('totalMinor', bk.total_minor::text, 'advanceMinor', bk.advance_minor::text,
        'balanceMinor', bk.balance_minor::text, 'currency', bk.currency),
      'holdExpiresAt', case when bk.status = 'pending_payment' then bk.hold_expires_at end,
      'confirmedAt', bk.confirmed_at, 'cancelledAt', bk.cancelled_at, 'reviewRequired', bk.review_required,
      'createdAt', bk.created_at, 'owner', case when bk.customer_id is null then 'guest' else 'customer' end,
      'allowedActions', case when bk.status = 'pending_payment' and bk.hold_expires_at > pg_catalog.now()
                               and not bk.review_required
                             then '["pay_advance"]'::jsonb else '[]'::jsonb end,
      'contact', case when bc.booking_id is null then null else pg_catalog.jsonb_build_object(
        'nameCiphertext', bc.name_ciphertext, 'emailCiphertext', bc.email_ciphertext,
        'phoneCiphertext', bc.phone_ciphertext) end)
    into r
    from app_private.bookings bk
    join app_private.worker_profiles w on w.id = bk.worker_id
    join app_private.cities c on c.id = bk.event_city_id
    left join app_private.booking_contacts bc on bc.booking_id = bk.id
    where bk.id = p_booking;
  return r;
end;
$$;

alter function app_private.booking_reader(uuid, uuid, text) owner to wb_booking_owner;
alter function app_api.booking_list(uuid, text, timestamptz, uuid, integer) owner to wb_booking_owner;
alter function app_api.booking_detail(uuid, uuid, text) owner to wb_booking_owner;
revoke create on schema app_private, app_api from wb_booking_owner;

revoke all on function app_private.booking_reader(uuid, uuid, text),
  app_api.booking_list(uuid, text, timestamptz, uuid, integer), app_api.booking_detail(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function app_api.booking_list(uuid, text, timestamptz, uuid, integer),
  app_api.booking_detail(uuid, uuid, text) to app_read;
