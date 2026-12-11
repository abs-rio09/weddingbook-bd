-- B06-02 · 2/6 · Enums and shared helper contracts.

create type app_private.account_role as enum ('customer', 'worker', 'admin');
create type app_private.account_status as enum ('invited', 'active', 'suspended', 'revoked');
create type app_private.worker_status as enum ('draft', 'pending', 'approved', 'suspended', 'rejected');
create type app_private.verification_status as enum ('pending', 'verified', 'rejected');
create type app_private.review_decision as enum ('pending', 'approved', 'rejected');
create type app_private.guest_purpose as enum ('checkout', 'track', 'step_up');
create type app_private.challenge_status as enum ('pending', 'consumed', 'locked', 'expired');
create type app_private.delivery_status as enum ('queued', 'sent', 'failed');
create type app_private.grant_scope as enum ('checkout', 'booking');
create type app_private.booking_status as enum (
  'pending_payment', 'confirmed', 'cancellation_requested', 'cancelled', 'expired', 'completed'
);
create type app_private.slot_kind as enum ('open', 'blocked', 'held', 'reserved');
create type app_private.payment_environment as enum ('sandbox', 'live');
create type app_private.payment_status as enum ('initiated', 'pending', 'validated', 'failed', 'expired');
create type app_private.payment_event_source as enum ('ipn', 'return', 'poll', 'operator');
create type app_private.refund_status as enum ('requested', 'verified', 'failed');
create type app_private.case_status as enum ('open', 'resolved');
create type app_private.cancellation_status as enum ('pending', 'approved', 'denied');
create type app_private.review_status as enum ('published', 'hidden');
create type app_private.actor_kind as enum ('account', 'guest', 'system');
create type app_private.outbox_status as enum ('queued', 'sending', 'sent', 'failed', 'expired');

-- Keeps updated_at honest on mutable entities.
create function app_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

-- Append-only tables (audit, payment evidence) reject UPDATE and DELETE.
create function app_private.reject_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% on %.% is not allowed (append-only)', tg_op, tg_table_schema, tg_table_name
    using errcode = 'P0001';
end;
$$;

-- Advance amount in integer poisha: round half up of total * bps / 10000,
-- computed in numeric to avoid bigint overflow (INVARIANTS.md).
create function app_private.advance_minor(total_minor bigint, advance_bps integer default 3000)
returns bigint
language sql
immutable
strict
set search_path = ''
as $$
  select case
    when total_minor <= 0 then null
    when advance_bps < 0 or advance_bps > 10000 then null
    -- div() is exact integer division; plain numeric '/' may round at large scale.
    else pg_catalog.div(total_minor::numeric * advance_bps + 5000, 10000)::bigint
  end;
$$;

revoke execute on all functions in schema app_private from public, anon, authenticated, service_role;
