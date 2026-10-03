-- ===========================================================================
-- Resale Inventory - private photo storage
--
-- Run once in the Supabase SQL Editor.
-- Safe to re-run.
-- ===========================================================================

-- Make the photo bucket private.
--
-- Photos are then reachable ONLY through a temporary signed link that the app
-- requests while you are signed in. Guessing a path gets an attacker nothing,
-- and a leaked link stops working when it expires.
update storage.buckets
   set public = false
 where id = 'item-images';

-- Supabase Storage enforces access through Row Level Security on
-- storage.objects, exactly like an ordinary table.
--
-- This grants the `authenticated` role full access to this one bucket. The
-- `anon` role is not mentioned in any storage policy, so it gets nothing -
-- which is what makes the private bucket actually private.
drop policy if exists "owner only" on storage.objects;
create policy "owner only"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'item-images')
  with check (bucket_id = 'item-images');
