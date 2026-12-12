-- B06-03 · Deterministic fictional demo catalog. LOCAL ONLY (loaded by `supabase db reset --local`).
-- All people, names and contacts are invented. Emails use the reserved .invalid TLD.
-- IDs are md5-derived so every reset produces identical rows.

create or replace function pg_temp.sid(kind text, n integer) returns uuid
language sql immutable as $$
  -- md5-derived, with RFC 4122 version 4 / variant bits so strict UUID validators accept it.
  select (substr(h, 1, 12) || '4' || substr(h, 14, 3) || '8' || substr(h, 18, 15))::uuid
  from (select md5('wb-seed-' || kind || '-' || n) as h) x
$$;

insert into app_private.cities (id, slug, name_en, name_bn) values
  (pg_temp.sid('city', 1), 'dhaka', 'Dhaka', 'ঢাকা'),
  (pg_temp.sid('city', 2), 'chattogram', 'Chattogram', 'চট্টগ্রাম'),
  (pg_temp.sid('city', 3), 'sylhet', 'Sylhet', 'সিলেট'),
  (pg_temp.sid('city', 4), 'rajshahi', 'Rajshahi', 'রাজশাহী');
insert into app_private.cities (id, slug, name_en, name_bn, active) values
  (pg_temp.sid('city', 5), 'khulna', 'Khulna', 'খুলনা', false);  -- inactive: never public

insert into app_private.service_categories (id, slug, name_en, name_bn) values
  (pg_temp.sid('cat', 1), 'photography', 'Photography', 'ফটোগ্রাফি'),
  (pg_temp.sid('cat', 2), 'videography', 'Videography', 'ভিডিওগ্রাফি'),
  (pg_temp.sid('cat', 3), 'makeup', 'Bridal makeup', 'ব্রাইডাল মেকআপ'),
  (pg_temp.sid('cat', 4), 'mehendi', 'Mehendi', 'মেহেদি'),
  (pg_temp.sid('cat', 5), 'decoration', 'Decoration', 'ডেকোরেশন'),
  (pg_temp.sid('cat', 6), 'catering', 'Catering', 'ক্যাটারিং');
insert into app_private.service_categories (id, slug, name_en, active) values
  (pg_temp.sid('cat', 7), 'fireworks', 'Fireworks', false);  -- inactive: never public

insert into app_private.policy_versions (id, policy_kind, version, content_digest, public_document_path, effective_at) values
  (pg_temp.sid('policy', 1), 'demo-bundle', 'demo-2026-12', 'b05fa3596d8451dcb4accae08c0106201898bce4b8c15ce10febe9c55a7ace0b',
   '/policies/demo-2026-12', '2026-12-01T00:00:00Z');

-- 30 fictional workers. Worker n: city = ((n-1) % 4) + 1, primary category = ((n-1) % 6) + 1.
-- Status mix: 1-26 approved/active; 27 pending; 28 draft; 29 approved but account suspended; 30 suspended.
with names(n, first_name, last_name) as (
  select * from unnest(
    array[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],
    array['Ayaan','Nusrat','Rafiq','Tania','Imran','Sadia','Karim','Lamia','Fahim','Mitu',
          'Shuvo','Jannat','Rashed','Priya','Tanvir','Shirin','Arif','Mou','Nayeem','Rumana',
          'Sajid','Farzana','Hasib','Tumpa','Rakib','Sumaiya','Jewel','Anika','Babul','Keya'],
    array['Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft',
          'Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft',
          'Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft'])
)
insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data)
select pg_temp.sid('user', n), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       format('worker%s@example.invalid', lpad(n::text, 2, '0')),
       '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z',
       '{"provider":"email","providers":["email"]}', '{}'
from names;

insert into app_private.accounts (id, auth_user_id, role, status, email_verified_at, created_at)
select pg_temp.sid('account', n), pg_temp.sid('user', n), 'worker',
       case when n in (29, 30) then 'suspended' else 'active' end::app_private.account_status,
       '2026-12-01T00:00:00Z', timestamptz '2026-12-01T00:00:00Z' + n * interval '1 minute'
from generate_series(1, 30) as n;

with names(n, first_name, last_name) as (
  select * from unnest(
    array[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30],
    array['Ayaan','Nusrat','Rafiq','Tania','Imran','Sadia','Karim','Lamia','Fahim','Mitu',
          'Shuvo','Jannat','Rashed','Priya','Tanvir','Shirin','Arif','Mou','Nayeem','Rumana',
          'Sajid','Farzana','Hasib','Tumpa','Rakib','Sumaiya','Jewel','Anika','Babul','Keya'],
    array['Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft',
          'Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft',
          'Demo','Sample','Example','Test','Placeholder','Fiction','Mock','Model','Pilot','Draft'])
),
cats(i, slug, noun) as (
  values (1, 'photography', 'photographer'), (2, 'videography', 'videographer'), (3, 'makeup', 'makeup artist'),
         (4, 'mehendi', 'mehendi artist'), (5, 'decoration', 'decorator'), (6, 'catering', 'caterer')
)
insert into app_private.worker_profiles (id, account_id, city_id, slug, display_name, bio, status, is_demo, created_at)
select pg_temp.sid('worker', names.n), pg_temp.sid('account', names.n), pg_temp.sid('city', ((names.n - 1) % 4) + 1),
       lower(names.first_name || '-' || cats.slug || '-' || names.n),
       names.first_name || ' ' || names.last_name,
       format('Fictional demo %s for WeddingBook BD. Not a real person; profile exists only to test the catalog.', cats.noun),
       case when names.n = 27 then 'pending' when names.n = 28 then 'draft' when names.n = 30 then 'suspended'
            else 'approved' end::app_private.worker_status,
       true,
       timestamptz '2026-12-01T00:00:00Z' + names.n * interval '1 minute'
from names join cats on cats.i = ((names.n - 1) % 6) + 1;

insert into app_private.worker_private (worker_id, verification_status, consent_record)
select pg_temp.sid('worker', n), 'verified', 'synthetic demo profile, no real person'
from generate_series(1, 30) as n;

-- Primary qualification for every worker; a second one for every 5th worker.
insert into app_private.worker_categories (worker_id, category_id)
select pg_temp.sid('worker', n), pg_temp.sid('cat', ((n - 1) % 6) + 1) from generate_series(1, 30) as n;
insert into app_private.worker_categories (worker_id, category_id)
select pg_temp.sid('worker', n), pg_temp.sid('cat', (n % 6) + 1) from generate_series(5, 30, 5) as n;

-- Two offers in the primary category (basic + full), whole-taka prices in poisha.
insert into app_private.service_offers (id, worker_id, category_id, title, description, inclusions, exclusions,
                                        duration_text, capacity, price_minor)
select pg_temp.sid('offer', n * 10 + k), pg_temp.sid('worker', n), pg_temp.sid('cat', ((n - 1) % 6) + 1),
       case k when 1 then 'Basic package' else 'Full day package' end,
       case k when 1 then 'Demo basic service for a single event session.'
              else 'Demo full-day service covering the main ceremony and reception.' end,
       case k when 1 then '["Single session"]'::jsonb else '["Full day","Second event session"]'::jsonb end,
       '["Travel outside the city"]'::jsonb,
       case k when 1 then '4 hours' else '10 hours' end,
       case when ((n - 1) % 6) + 1 = 6 then 100 * k else null end,
       ((8000 + n * 500) * k) * 100
from generate_series(1, 30) as n, generate_series(1, 2) as k;

-- Secondary-category offer for every 5th worker, plus one inactive offer (never public).
insert into app_private.service_offers (id, worker_id, category_id, title, description, price_minor)
select pg_temp.sid('offer', n * 10 + 3), pg_temp.sid('worker', n), pg_temp.sid('cat', (n % 6) + 1),
       'Add-on service', 'Demo add-on service in a second category.', (5000 + n * 100) * 100
from generate_series(5, 30, 5) as n;
insert into app_private.service_offers (id, worker_id, category_id, title, description, price_minor, active)
values (pg_temp.sid('offer', 19), pg_temp.sid('worker', 1), pg_temp.sid('cat', 1),
        'Retired package', 'Inactive demo offer.', 100000, false);

-- A few blocked dates so availability has something to show.
insert into app_private.worker_day_slots (worker_id, event_date, kind, private_reason)
select pg_temp.sid('worker', n), date '2027-01-15' + n, 'blocked', 'demo block'
from generate_series(1, 10) as n;

-- B06-04 · Fixture identities (fictional, local only).
-- One admin is enough (no cap); one customer; one outstanding worker invite.
insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data)
values
  (pg_temp.sid('user', 101), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'admin@example.invalid', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z',
   '{"provider":"email","providers":["email"]}', '{}'),
  (pg_temp.sid('user', 102), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'customer@example.invalid', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z',
   '{"provider":"email","providers":["email"]}', '{}');

insert into app_private.accounts (id, auth_user_id, role, status, email_verified_at) values
  (pg_temp.sid('account', 101), pg_temp.sid('user', 101), 'admin', 'active', '2026-12-01T00:00:00Z'),
  (pg_temp.sid('account', 102), pg_temp.sid('user', 102), 'customer', 'active', '2026-12-01T00:00:00Z');
insert into app_private.customer_profiles (account_id, display_name)
  values (pg_temp.sid('account', 102), 'Demo Customer');

-- Invite nonce digest = sha256 hex of a local-only fixture nonce (not a secret).
insert into app_private.accounts (id, role, status, invite_nonce_digest, invite_expires_at) values
  (pg_temp.sid('account', 103), 'worker', 'invited',
   encode(extensions.digest('local-fixture-invite-103', 'sha256'), 'hex'), '2099-01-01T00:00:00Z');
