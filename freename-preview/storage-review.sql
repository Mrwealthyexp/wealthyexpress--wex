begin;
create schema if not exists registry_private;
revoke all on schema registry_private from public, anon, authenticated;
create table registry_private.wex_inquiries (
id uuid primary key default gen_random_uuid(), company text not null check(length(company) between 1 and 120), email text not null check(length(email) between 3 and 254), requirements text not null check(length(requirements) between 1 and 2000), consent_at timestamptz not null, created_at timestamptz not null default now());
create table registry_private.wex_royalty_events (
provider_event_id text primary key, provider_transaction_id text not null, domain text not null, currency text not null check(currency ~ '^[A-Z]{3}$'), amount_minor bigint not null, status text not null check(status in ('pending','confirmed','claimed','reversed')), occurred_at timestamptz not null, source_reference text not null);
alter table registry_private.wex_inquiries enable row level security;
alter table registry_private.wex_royalty_events enable row level security;
revoke all on all tables in schema registry_private from public, anon, authenticated;
commit;