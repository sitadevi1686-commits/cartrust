-- Reality Check admin data. Run once in Supabase → SQL Editor (or `supabase db push`).
-- RLS is on with no policies: only the server (service-role key) can read or write.

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  file_name text not null,
  as_of int not null,
  rows int not null,
  red int not null default 0,
  amber int not null default 0,
  green int not null default 0,
  out_of_market int not null default 0,
  errors int not null default 0
);

create table if not exists public.listings (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  batch_id uuid not null references public.batches (id) on delete cascade,
  name text not null,
  year int,
  km_driven numeric,
  selling_price numeric,
  fuel text,
  transmission text,
  owner text,
  fair_price numeric,
  fair_low numeric,
  fair_high numeric,
  gap_pct numeric,
  verdict text not null check (verdict in ('red', 'amber', 'green', 'out_of_market', 'error')),
  flags text[] not null default '{}',
  reasons text,
  review text check (review in ('confirmed_fake', 'false_alarm', 'unsure')),
  review_note text,
  reviewed_at timestamptz
);

create index if not exists listings_batch_idx on public.listings (batch_id);
create index if not exists listings_verdict_idx on public.listings (verdict, id desc);

alter table public.batches enable row level security;
alter table public.listings enable row level security;
