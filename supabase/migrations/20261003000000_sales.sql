-- ===========================================================================
-- Resale Inventory - sales
--
-- Run once in the Supabase SQL Editor. Safe to re-run.
--
-- Deliberately minimal: the selling price and the date are all that is needed.
-- Profit is worked out as sale_price minus items.cost, and is NOT stored, so
-- correcting a cost later automatically corrects every profit figure.
-- ===========================================================================

create table if not exists public.sales (
  -- The item id IS the primary key: one sale per item. Selling the same
  -- garment twice is not a thing, and this makes that impossible rather than
  -- merely discouraged.
  item_id    uuid primary key references public.items (id) on delete cascade,
  sale_price numeric(10, 2) not null check (sale_price >= 0),
  sale_date  date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists sales_sale_date_idx on public.sales (sale_date desc);

alter table public.sales enable row level security;

drop policy if exists "owner only" on public.sales;
create policy "owner only"
  on public.sales
  for all
  to authenticated
  using (true)
  with check (true);
