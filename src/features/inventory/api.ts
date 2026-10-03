import { supabase } from '../../lib/supabase'
import type { Item, ItemDraft } from './types'

/** Every item, newest first. */
export async function fetchItems(): Promise<Item[]> {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Item[]
}

/** One item, or `null` if it does not exist (or belongs to someone else). */
export async function fetchItem(id: string): Promise<Item | null> {
  const { data, error } = await supabase
    .from('items')
    .select('*')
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
