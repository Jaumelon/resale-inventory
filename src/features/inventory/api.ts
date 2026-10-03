import { supabase } from '../../lib/supabase'
import type { Item, ItemDraft } from './types'

/**
 * Pulls an item's photos along with the item itself, so a grid of 20 cards
 * costs one request rather than 21.
 */
const ITEM_SELECT = '*, item_images(storage_path, thumbnail_path, position)'

/** Every item, newest first. */
export async function fetchItems(): Promise<Item[]> {
  const { data, error } = await supabase
    .from('items')
    .select(ITEM_SELECT)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Item[]
}

/** One item, or `null` if it does not exist (or belongs to someone else). */
export async function fetchItem(id: string): Promise<Item | null> {
  const { data, error } = await supabase
    .from('items')
    .select(ITEM_SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as Item | null) ?? null
}

/** Inserts a new item and returns the stored row. */
export async function createItem(draft: ItemDraft): Promise<Item> {
  const { data, error } = await supabase
    .from('items')
    .insert(draft)
    .select()
    .single()

  if (error) throw error
  return data as Item
}

/** Records where an item's photo lives. */
export async function saveItemImage(
  itemId: string,
  storagePath: string,
  thumbnailPath: string,
): Promise<void> {
  const { error } = await supabase.from('item_images').insert({
    item_id: itemId,
    storage_path: storagePath,
    thumbnail_path: thumbnailPath,
    position: 0,
  })

  if (error) throw error
}

/**
 * The path to use for an item's photo.
 *
 * Falls back to the full-size image when no thumbnail was stored, so an item
 * that predates thumbnails still renders something.
 */
export function primaryImagePath(item: Item, variant: 'thumb' | 'full'): string | null {
  const images = [...(item.item_images ?? [])].sort((a, b) => a.position - b.position)
  const image = images[0]
  if (!image) return null

  return variant === 'full' ? image.storage_path : (image.thumbnail_path ?? image.storage_path)
}

/**
 * The distinct categories already in use, for the autocomplete list.
 *
 * Deduplicated case-insensitively but keeping the first spelling seen, so
 * "Shoes" and "shoes" produce one suggestion rather than two - which matters
 * because the future stats group by category.
 */
export async function fetchCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('items')
    .select('category')
    .not('category', 'is', null)

  if (error) throw error

  const seen = new Map<string, string>()
  for (const row of (data ?? []) as { category: string | null }[]) {
    const value = row.category?.trim()
    if (!value) continue
    const key = value.toLowerCase()
    if (!seen.has(key)) seen.set(key, value)
  }

  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}
