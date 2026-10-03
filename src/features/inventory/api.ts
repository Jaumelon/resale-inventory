import type { ProcessedImage } from '../../lib/image'
import { supabase } from '../../lib/supabase'
import { ITEM_IMAGE_BUCKET, newPhotoKey, uploadItemPhoto } from './storage'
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
 * Gives an item a photo, replacing whatever it had before.
 *
 * The new image is uploaded first and the old files deleted afterwards, so a
 * failure part-way through can never leave the item with no photo at all.
 */
export async function replaceItemPhoto(itemId: string, image: ProcessedImage): Promise<void> {
  const uploaded = await uploadItemPhoto(newPhotoKey(), image)

  const { data: existing, error: readError } = await supabase
    .from('item_images')
    .select('id, storage_path, thumbnail_path')
    .eq('item_id', itemId)

  if (readError) throw readError

  const { error: insertError } = await supabase.from('item_images').insert({
    item_id: itemId,
    storage_path: uploaded.fullPath,
    thumbnail_path: uploaded.thumbPath,
    position: 0,
  })

  if (insertError) throw insertError

  const previous = (existing ?? []) as {
    id: string
    storage_path: string
    thumbnail_path: string | null
  }[]

  if (previous.length === 0) return

  const paths = previous.flatMap((row) =>
    [row.storage_path, row.thumbnail_path].filter((path): path is string => Boolean(path)),
  )

  if (paths.length > 0) {
    await supabase.storage.from(ITEM_IMAGE_BUCKET).remove(paths)
  }

  await supabase
    .from('item_images')
    .delete()
    .in(
      'id',
      previous.map((row) => row.id),
    )
}

/**
 * Deletes an item along with its photo.
 *
 * The row is removed first and the files afterwards, deliberately: once the row
 * is gone the item is gone, which is what the user asked for. If the file
 * cleanup then fails, the result is a stray object costing a few kilobytes that
 * nobody will ever see - far better than an item the user cannot get rid of.
 * The `item_images` rows disappear on their own via `on delete cascade`.
 */
export async function deleteItem(id: string): Promise<void> {
  const { data: images, error: readError } = await supabase
    .from('item_images')
    .select('storage_path, thumbnail_path')
    .eq('item_id', id)

  if (readError) throw readError

  const { error: deleteError } = await supabase.from('items').delete().eq('id', id)
  if (deleteError) throw deleteError

  const paths = ((images ?? []) as {
    storage_path: string
    thumbnail_path: string | null
  }[])
    .flatMap((row) => [row.storage_path, row.thumbnail_path])
    .filter((path): path is string => Boolean(path))

  if (paths.length > 0) {
    // Best effort. The item is already gone, so a failure here must not be
    // reported as "could not delete".
    await supabase.storage.from(ITEM_IMAGE_BUCKET).remove(paths)
  }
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
