-- B06-02 · 5/6 · Payment and operations (9 tables).

create table app_private.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references app_private.bookings (id) on delete restrict,
  provider text not null check (char_length(provider) between 1 and 32),
  environment app_private.payment_environment not null,
  merchant_tran_id text not null check (char_length(merchant_tran_id) between 1 and 64),
  expected_minor bigint not null check (expected_minor > 0),
  currency text not null default 'BDT' check (currency = 'BDT'),
  status app_private.payment_status not null default 'initiated',
  provider_validation_id text check (char_length(provider_validation_id) <= 128),
  bank_transaction_id text check (char_length(bank_transaction_id) <= 128),
  observed_minor bigint check (observed_minor >= 0),
  observed_currency text check (char_length(observed_currency) = 3),
  captured_minor bigint check (captured_minor >= 0),
  captured_currency text check (char_length(captured_currency) = 3),
  risk_level integer check (risk_level >= 0),
  verified_at timestamptz,
  session_ciphertext text check (char_length(session_ciphertext) <= 8192),
  session_expires_at timestamptz,
  initiation_lease_until timestamptz,
  key_version integer check (key_version >= 1),
  next_check_at timestamptz,
  last_error_code text check (char_length(last_error_code) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, environment, merchant_tran_id),
  unique (id, booking_id),
  constraint payment_attempts_validated_evidence check (
    status <> 'validated' or (verified_at is not null and provider_validation_id is not null and captured_minor is not null)
  )
);
create unique index payment_attempts_validation_id on app_private.payment_attempts (provider, environment, provider_validation_id)
  where provider_validation_id is not null;
create unique index payment_attempts_bank_tran_id on app_private.payment_attempts (provider, environment, bank_transaction_id)
  where bank_transaction_id is not null;
-- At most one unresolved attempt per booking.
create unique index payment_attempts_one_unresolved on app_private.payment_attempts (booking_id)
  where status in ('initiated', 'pending');
create index payment_attempts_booking_idx on app_private.payment_attempts (booking_id, created_at);
create index payment_attempts_check_idx on app_private.payment_attempts (status, next_check_at);

-- A validated attempt never regresses.
create function app_private.payment_attempts_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'validated' and new.status <> 'validated' then
    raise exception 'validated payment attempt cannot regress' using errcode = 'P0001';
  end if;
  if (new.booking_id, new.provider, new.environment, new.merchant_tran_id, new.expected_minor, new.currency)
     is distinct from
     (old.booking_id, old.provider, old.environment, old.merchant_tran_id, old.expected_minor, old.currency) then
    raise exception 'payment attempt identity is immutable' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create table app_private.payment_events (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references app_private.payment_attempts (id) on delete restrict,
  event_key text not null check (char_length(event_key) between 1 and 128),
  source app_private.payment_event_source not null,
  kind text not null check (char_length(kind) between 1 and 64),
  redacted_evidence jsonb not null default '{}' check (jsonb_typeof(redacted_evidence) = 'object'),
  received_at timestamptz not null default now(),
  provider_observed_at timestamptz,
  outcome text not null check (char_length(outcome) between 1 and 64),
  created_at timestamptz not null default now(),
  unique (attempt_id, event_key)
);
create index payment_events_attempt_idx on app_private.payment_events (attempt_id, received_at);

create table app_private.payment_allocations (
  booking_id uuid primary key references app_private.bookings (id) on delete restrict,
  attempt_id uuid not null unique,
  allocated_minor bigint not null check (allocated_minor > 0),
  allocated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (attempt_id, booking_id) references app_private.payment_attempts (id, booking_id) on delete restrict
);

create table app_private.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references app_private.payment_attempts (id) on delete restrict,
  provider_ref text check (char_length(provider_ref) between 1 and 128),
  requested_minor bigint not null check (requested_minor > 0),
  verified_minor bigint check (verified_minor > 0),
  status app_private.refund_status not null default 'requested',
  requested_by uuid not null references app_private.accounts (id) on delete restrict,
  evidence_code text check (char_length(evidence_code) <= 64),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_ref, attempt_id),
  -- No fake refunds: verified requires a provider reference, amount and evidence.
  constraint payment_refunds_verified_evidence check (
    status <> 'verified'
    or (verified_minor is not null and provider_ref is not null and evidence_code is not null and resolved_at is not null)
  ),
  check (verified_minor is null or verified_minor <= requested_minor)
);

create table app_private.reconciliation_cases (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references app_private.bookings (id) on delete restrict,
  attempt_id uuid,
  reason_code text not null check (char_length(reason_code) between 1 and 64),
  status app_private.case_status not null default 'open',
  opened_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references app_private.accounts (id) on delete restrict,
  resolution_code text check (char_length(resolution_code) <= 64),
  note_redacted text check (char_length(note_redacted) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (attempt_id, booking_id) references app_private.payment_attempts (id, booking_id) on delete restrict,
  constraint reconciliation_cases_resolution check (
    (status = 'open') = (resolved_at is null and resolution_code is null)
  )
);
-- One open case per booking/attempt/reason, null attempt included.
create unique index reconciliation_cases_one_open on app_private.reconciliation_cases (booking_id, attempt_id, reason_code)
  nulls not distinct where status = 'open';
create index reconciliation_cases_status_idx on app_private.reconciliation_cases (status, opened_at);

create table app_private.cancellation_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references app_private.bookings (id) on delete restrict,
  status app_private.cancellation_status not null default 'pending',
  requested_at timestamptz not null default now(),
  reason text not null check (char_length(reason) between 1 and 1000),
  resolved_by uuid references app_private.accounts (id) on delete restrict,
  resolved_at timestamptz,
  resolution_code text check (char_length(resolution_code) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cancellation_requests_resolution check ((status = 'pending') = (resolved_at is null))
);
create unique index cancellation_requests_one_pending on app_private.cancellation_requests (booking_id)
  where status = 'pending';
create index cancellation_requests_status_idx on app_private.cancellation_requests (status, requested_at);

create table app_private.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references app_private.bookings (id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  status app_private.review_status not null default 'published',
  moderated_by uuid references app_private.accounts (id) on delete restrict,
  moderation_reason text check (char_length(moderation_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reviews_status_idx on app_private.reviews (status, created_at);

create table app_private.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_kind app_private.actor_kind not null,
  account_id uuid references app_private.accounts (id) on delete restrict,
  guest_id uuid references app_private.guest_principals (id) on delete restrict,
  action text not null check (char_length(action) between 1 and 64),
  target_type text not null check (char_length(target_type) between 1 and 64),
  target_id uuid,
  reason_code text check (char_length(reason_code) <= 64),
  correlation_id uuid not null,
  redacted_meta jsonb not null default '{}' check (jsonb_typeof(redacted_meta) = 'object'),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint audit_events_actor_shape check (
    case actor_kind
      when 'account' then account_id is not null and guest_id is null
      when 'guest' then guest_id is not null and account_id is null
      when 'system' then account_id is null and guest_id is null
    end
  )
);
create index audit_events_target_idx on app_private.audit_events (target_type, target_id, occurred_at);
create index audit_events_account_idx on app_private.audit_events (account_id, occurred_at);

create table app_private.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references app_private.bookings (id) on delete restrict,
  challenge_id uuid references app_private.guest_challenges (id) on delete restrict,
  kind text not null check (char_length(kind) between 1 and 64),
  payload_ciphertext text check (char_length(payload_ciphertext) <= 16384),
  key_version integer check (key_version >= 1),
  dedupe_key text not null unique check (char_length(dedupe_key) between 1 and 200),
  status app_private.outbox_status not null default 'queued',
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  lease_until timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_outbox_owner_xor check (num_nonnulls(booking_id, challenge_id) = 1),
  constraint notification_outbox_payload_key check ((payload_ciphertext is null) = (key_version is null))
);
create index notification_outbox_due_idx on app_private.notification_outbox (status, next_attempt_at);
