-- ===========================================================================
-- Resale Inventory - initial schema
--
-- Run once in the Supabase SQL Editor.
-- Safe to re-run: every statement is guarded with IF NOT EXISTS / OR REPLACE.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- items - one row per garment bought for resale
-- ---------------------------------------------------------------------------
create table if not exists public.items (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  description    text,
  category       text,
  size           text,
  brand          text,
  cost           numeric(10, 2),
  asking_price   numeric(10, 2),
  purchase_date  date,
  purchase_place text,
  status         text not null default 'in_stock'
                 check (status in ('in_stock', 'sold')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.items is 'One row per garment bought for resale.';

comment on column public.items.title is
  'Short description shown on the grid card.';

comment on column public.items.category is
  'Free text, matched case-insensitively so "Shoes" and "shoes" stay one category.';

-- ---------------------------------------------------------------------------
-- item_images
--
-- One-to-many on purpose. The UI shows a single photo per item for now, but
-- keeping the relationship means adding a second photo later is purely a UI
-- change - no migration, no data reshaping.
--
-- Stores PATHS, never full URLs, so the storage backend can move from Supabase
-- Storage to R2 or Cloudinary later without touching a single row.
-- ---------------------------------------------------------------------------
create table if not exists public.item_images (
  id             uuid primary key default gen_random_uuid(),
  item_id        uuid not null references public.items (id) on delete cascade,
  storage_path   text not null,
  thumbnail_path text,
  position       integer not null default 0,
  created_at     timestamptz not null default now()
);

comment on table public.item_images is
  'Storage paths for item photos and their grid thumbnails.';

-- ---------------------------------------------------------------------------
-- Indexes
--
-- lower(category) so the case-insensitive category filter can use an index.
-- ---------------------------------------------------------------------------
create index if not exists items_status_idx     on public.items (status);
create index if not exists items_category_idx   on public.items (lower(category));
create index if not exists items_created_at_idx on public.items (created_at desc);
create index if not exists item_images_item_idx on public.item_images (item_id);

-- ---------------------------------------------------------------------------
-- Keep updated_at honest, so "last edited" is never wrong
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists items_touch_updated_at on public.items;
create trigger items_touch_updated_at
  before update on public.items
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- Both tables get RLS enabled plus a policy for the `authenticated` role only.
-- There is deliberately NO policy for `anon`, so an unauthenticated request
-- sees nothing at all - even if someone obtains the public API key, which is
-- shipped inside the front-end JavaScript and therefore not secret.
--
-- RLS is default-deny: enabling it with no matching policy blocks everything.
-- ---------------------------------------------------------------------------
alter table public.items       enable row level security;
alter table public.item_images enable row level security;

drop policy if exists "owner only" on public.items;
create policy "owner only"
  on public.items
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "owner only" on public.item_images;
create policy "owner only"
  on public.item_images
  for all
  to authenticated
  using (true)
  with check (true);
