-- Dealer outreach: car dealers found on OpenStreetMap, their proposal drafts and send status.
-- Run once in Supabase → SQL Editor after 0001_init.sql. RLS on, no policies: server-only access.

create table if not exists public.dealers (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  osm_id text not null unique,               -- e.g. node/123, so re-running a search never duplicates
  name text not null,
  city text,
  address text,
  phone text,
  website text,
  email text,
  email_source text check (email_source in ('osm', 'website', 'manual')),
  lat double precision,
  lon double precision,
  status text not null default 'found'
    check (status in ('found', 'drafted', 'approved', 'sent', 'replied', 'skipped', 'unsubscribed', 'failed')),
  draft_subject text,
  draft_body text,
  sent_at timestamptz,
  error text,
  notes text,
  unsubscribe_token uuid not null default gen_random_uuid() unique
);

create index if not exists dealers_status_idx on public.dealers (status, id desc);
create index if not exists dealers_sent_idx on public.dealers (sent_at);

-- Addresses that opted out (or bounced): never emailed again, even if found by a later search.
create table if not exists public.suppressions (
  email text primary key,
  created_at timestamptz not null default now(),
  reason text not null default 'unsubscribed'
);

alter table public.dealers enable row level security;
alter table public.suppressions enable row level security;
