-- B06-02 · 4/6 · Guest identity (3) and booking/schedule (4) tables.

create table app_private.guest_principals (
  id uuid primary key default gen_random_uuid(),
  contact_ciphertext text not null check (char_length(contact_ciphertext) <= 4096),
  contact_lookup_hmac text not null check (char_length(contact_lookup_hmac) <= 256),
  verified_at timestamptz not null,
  key_version integer not null check (key_version >= 1),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
-- Deliberately no unique contact: one principal per checkout, no email-wide access.
create index guest_principals_lookup_idx on app_private.guest_principals (contact_lookup_hmac);

create table app_private.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^[A-Z0-9-]{8,32}$'),
  customer_id uuid references app_private.accounts (id) on delete restrict,
  guest_id uuid unique references app_private.guest_principals (id) on delete restrict,
  worker_id uuid not null references app_private.worker_profiles (id) on delete restrict,
  offer_id uuid not null,
  event_city_id uuid not null references app_private.cities (id) on delete restrict,
  event_date date not null,
  event_type text not null check (char_length(event_type) between 1 and 50),
  guest_count integer check (guest_count > 0),
  status app_private.booking_status not null default 'pending_payment',
  offer_version integer not null check (offer_version >= 1),
  offer_snapshot jsonb not null check (jsonb_typeof(offer_snapshot) = 'object'),
  policy_id uuid not null references app_private.policy_versions (id) on delete restrict,
  total_minor bigint not null check (total_minor > 0),
  advance_minor bigint not null check (advance_minor > 0),
  balance_minor bigint not null check (balance_minor >= 0),
  currency text not null default 'BDT' check (currency = 'BDT'),
  hold_expires_at timestamptz not null,
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  review_required boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Exactly one owner: account customer XOR verified guest.
  constraint bookings_owner_xor check (num_nonnulls(customer_id, guest_id) = 1),
  constraint bookings_money_sum check (total_minor = advance_minor + balance_minor),
  unique (id, worker_id, event_date),
  unique (id, guest_id),
  foreign key (offer_id, worker_id) references app_private.service_offers (id, worker_id) on delete restrict
);
create index bookings_customer_idx on app_private.bookings (customer_id, created_at, id);
create index bookings_worker_date_idx on app_private.bookings (worker_id, event_date, status);
create index bookings_hold_idx on app_private.bookings (status, hold_expires_at);

-- Owner, worker, date and quote are immutable once a booking exists.
create function app_private.bookings_guard_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.id, new.reference, new.customer_id, new.guest_id, new.worker_id, new.offer_id,
      new.event_city_id, new.event_date, new.offer_version, new.offer_snapshot, new.policy_id,
      new.total_minor, new.advance_minor, new.balance_minor, new.currency, new.created_at)
     is distinct from
     (old.id, old.reference, old.customer_id, old.guest_id, old.worker_id, old.offer_id,
      old.event_city_id, old.event_date, old.offer_version, old.offer_snapshot, old.policy_id,
      old.total_minor, old.advance_minor, old.balance_minor, old.currency, old.created_at) then
    raise exception 'booking owner, worker, date and quote are immutable' using errcode = 'P0001';
  end if;
  -- No resurrection from terminal states.
  if old.status in ('cancelled', 'expired', 'completed') and new.status is distinct from old.status then
    raise exception 'booking in terminal state % cannot change status', old.status using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create table app_private.booking_contacts (
  booking_id uuid primary key references app_private.bookings (id) on delete restrict,
  name_ciphertext text not null check (char_length(name_ciphertext) <= 4096),
  email_ciphertext text not null check (char_length(email_ciphertext) <= 4096),
  phone_ciphertext text not null check (char_length(phone_ciphertext) <= 4096),
  address_ciphertext text not null check (char_length(address_ciphertext) <= 8192),
  notes_ciphertext text check (char_length(notes_ciphertext) <= 8192),
  key_version integer not null check (key_version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.worker_day_slots (
  worker_id uuid not null references app_private.worker_profiles (id) on delete restrict,
  event_date date not null,
  kind app_private.slot_kind not null default 'open',
  booking_id uuid unique,
  hold_expires_at timestamptz,
  private_reason text check (char_length(private_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One durable lock row per worker/date (open placeholder serializes absence).
  primary key (worker_id, event_date),
  foreign key (booking_id, worker_id, event_date)
    references app_private.bookings (id, worker_id, event_date) on delete restrict,
  constraint worker_day_slots_kind_shape check (
    case kind
      when 'open' then booking_id is null and hold_expires_at is null
      when 'blocked' then booking_id is null and hold_expires_at is null
      when 'held' then booking_id is not null and hold_expires_at is not null
      when 'reserved' then booking_id is not null and hold_expires_at is null
    end
  )
);
create index worker_day_slots_cleanup_idx on app_private.worker_day_slots (kind, hold_expires_at);

create table app_private.idempotency_requests (
  id uuid primary key default gen_random_uuid(),
  actor_account_id uuid references app_private.accounts (id) on delete restrict,
  guest_id uuid references app_private.guest_principals (id) on delete restrict,
  operation text not null check (char_length(operation) between 1 and 64),
  request_key text not null check (char_length(request_key) between 8 and 128),
  request_fingerprint text not null check (char_length(request_fingerprint) between 1 and 256),
  resource_id uuid,
  outcome_code text check (char_length(outcome_code) <= 64),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint idempotency_actor_xor check (num_nonnulls(actor_account_id, guest_id) = 1)
);
create unique index idempotency_account_key on app_private.idempotency_requests (actor_account_id, operation, request_key)
  where actor_account_id is not null;
create unique index idempotency_guest_key on app_private.idempotency_requests (guest_id, operation, request_key)
  where guest_id is not null;

create table app_private.guest_challenges (
  id uuid primary key default gen_random_uuid(),
  purpose app_private.guest_purpose not null,
  guest_id uuid references app_private.guest_principals (id) on delete restrict,
  booking_id uuid references app_private.bookings (id) on delete restrict,
  contact_ciphertext text check (char_length(contact_ciphertext) <= 4096),
  destination_hmac text not null check (char_length(destination_hmac) <= 256),
  code_hmac text not null check (char_length(code_hmac) <= 256),
  pre_session_digest text not null check (char_length(pre_session_digest) <= 256),
  ip_hmac text not null check (char_length(ip_hmac) <= 256),
  rate_scope_digest text not null check (char_length(rate_scope_digest) <= 256),
  failed_attempt_times timestamptz[] not null default '{}' check (cardinality(failed_attempt_times) <= 5),
  key_version integer not null check (key_version >= 1),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  attempt_count integer not null default 0 check (attempt_count between 0 and 5),
  status app_private.challenge_status not null default 'pending',
  delivery_status app_private.delivery_status not null default 'queued',
  created_at timestamptz not null default now(),
  constraint guest_challenges_consumed check ((status = 'consumed') = (consumed_at is not null)),
  -- Checkout proofs are not tied to an existing booking.
  constraint guest_challenges_checkout_unbound check (purpose <> 'checkout' or booking_id is null)
);
create index guest_challenges_destination_idx on app_private.guest_challenges (destination_hmac, purpose, created_at);
create index guest_challenges_expiry_idx on app_private.guest_challenges (expires_at, status);
create index guest_challenges_scope_idx on app_private.guest_challenges (rate_scope_digest, created_at);
create index guest_challenges_ip_idx on app_private.guest_challenges (ip_hmac, created_at);

create table app_private.guest_grants (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references app_private.guest_principals (id) on delete restrict,
  booking_id uuid,
  scope app_private.grant_scope not null,
  token_digest text not null unique check (char_length(token_digest) between 32 and 256),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  verified_at timestamptz not null,
  step_up_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  -- checkout scope iff no booking; booking scope must match the booking's guest.
  constraint guest_grants_scope_shape check ((scope = 'checkout') = (booking_id is null)),
  foreign key (booking_id, guest_id) references app_private.bookings (id, guest_id) on delete restrict
);
create index guest_grants_guest_idx on app_private.guest_grants (guest_id, expires_at);
create index guest_grants_booking_idx on app_private.guest_grants (booking_id, revoked_at);
