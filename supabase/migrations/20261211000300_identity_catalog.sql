-- B06-02 · 3/6 · Identity and catalog (11 tables). docs/data/SCHEMA.md.

create table app_private.accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete restrict,
  role app_private.account_role not null,
  status app_private.account_status not null default 'invited',
  email_verified_at timestamptz,
  invite_email_ciphertext text check (char_length(invite_email_ciphertext) <= 4096),
  invite_email_hmac text check (char_length(invite_email_hmac) <= 256),
  invite_nonce_digest text check (char_length(invite_nonce_digest) <= 256),
  invite_expires_at timestamptz,
  invite_delivery_status text check (char_length(invite_delivery_status) <= 32),
  invite_delivery_lease_until timestamptz,
  invite_next_attempt_at timestamptz,
  invite_delivery_attempts integer check (invite_delivery_attempts >= 0),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounts_active_needs_identity check (status <> 'active' or auth_user_id is not null)
);

create table app_private.customer_profiles (
  account_id uuid primary key references app_private.accounts (id) on delete restrict,
  display_name text not null check (char_length(display_name) between 1 and 100),
  phone text check (char_length(phone) between 6 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  name_en text not null check (char_length(name_en) between 1 and 100),
  name_bn text check (char_length(name_bn) between 1 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  name_en text not null check (char_length(name_en) between 1 and 100),
  name_bn text check (char_length(name_bn) between 1 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.worker_profiles (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references app_private.accounts (id) on delete restrict,
  city_id uuid not null references app_private.cities (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  display_name text not null check (char_length(display_name) between 1 and 100),
  bio text not null default '' check (char_length(bio) <= 2000),
  status app_private.worker_status not null default 'draft',
  is_demo boolean not null default false,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index worker_profiles_city_status_idx on app_private.worker_profiles (city_id, status, id);

create table app_private.worker_private (
  worker_id uuid primary key references app_private.worker_profiles (id) on delete restrict,
  phone text check (char_length(phone) between 6 and 20),
  private_notes text check (char_length(private_notes) <= 4000),
  consent_record text check (char_length(consent_record) <= 2000),
  verification_status app_private.verification_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.profile_submissions (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references app_private.worker_profiles (id) on delete restrict,
  base_version integer not null check (base_version >= 1),
  proposed_fields jsonb not null check (jsonb_typeof(proposed_fields) = 'object'),
  status app_private.review_decision not null default 'pending',
  resolved_by uuid references app_private.accounts (id) on delete restrict,
  resolved_at timestamptz,
  reason text check (char_length(reason) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_submissions_resolution check (
    (status = 'pending') = (resolved_at is null and resolved_by is null)
  )
);
-- One pending submission per worker.
create unique index profile_submissions_one_pending on app_private.profile_submissions (worker_id)
  where status = 'pending';

create table app_private.worker_categories (
  worker_id uuid not null references app_private.worker_profiles (id) on delete restrict,
  category_id uuid not null references app_private.service_categories (id) on delete restrict,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (worker_id, category_id)
);
create index worker_categories_category_idx on app_private.worker_categories (category_id, active, worker_id);

create table app_private.service_offers (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null,
  category_id uuid not null,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  inclusions jsonb not null default '[]' check (jsonb_typeof(inclusions) = 'array'),
  exclusions jsonb not null default '[]' check (jsonb_typeof(exclusions) = 'array'),
  duration_text text check (char_length(duration_text) <= 100),
  capacity integer check (capacity > 0),
  price_minor bigint not null check (price_minor > 0),
  currency text not null default 'BDT' check (currency = 'BDT'),
  version integer not null default 1 check (version >= 1),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, worker_id),
  foreign key (worker_id, category_id)
    references app_private.worker_categories (worker_id, category_id) on delete restrict
);
create index service_offers_worker_idx on app_private.service_offers (worker_id, active, price_minor, id);
create index service_offers_category_idx on app_private.service_offers (category_id, active, price_minor, id);

create table app_private.worker_media (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references app_private.worker_profiles (id) on delete restrict,
  object_key text not null unique check (char_length(object_key) between 1 and 512),
  alt_text text not null check (char_length(alt_text) between 1 and 300),
  sort_order integer not null default 0 check (sort_order >= 0),
  status app_private.review_decision not null default 'pending',
  media_type text not null check (media_type in ('image/jpeg', 'image/png', 'image/webp')),
  bytes bigint not null check (bytes > 0 and bytes <= 5242880),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index worker_media_worker_idx on app_private.worker_media (worker_id, status, sort_order);

create table app_private.policy_versions (
  id uuid primary key default gen_random_uuid(),
  policy_kind text not null check (char_length(policy_kind) between 1 and 50),
  version text not null check (char_length(version) between 1 and 50),
  content_digest text not null check (char_length(content_digest) between 1 and 256),
  public_document_path text not null check (char_length(public_document_path) between 1 and 300),
  effective_at timestamptz not null,
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  unique (policy_kind, version),
  check (retired_at is null or retired_at > effective_at)
);
