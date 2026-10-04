import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import type { ProcessedImage } from '../../lib/image'
import {
  createItem,
  deleteItem,
  fetchCategories,
  fetchItem,
  fetchItems,
  fetchSoldItems,
  primaryImagePath,
  replaceItemPhoto,
  saveItemImage,
  sellItem,
  sellItems,
  unsellItem,
  updateItem,
} from './api'
import { signedImageUrls } from './storage'
import type { Item, ItemDraft } from './types'

export const inventoryKeys = {
  items: ['items'] as const,
  sold: ['items', 'sold'] as const,
  item: (id: string) => ['items', id] as const,
  categories: ['categories'] as const,
  imageUrls: (variant: 'thumb' | 'full', paths: string[]) =>
    ['image-urls', variant, paths] as const,
}

/** In-stock items, for the main grid. */
export function useItems() {
  return useQuery({ queryKey: inventoryKeys.items, queryFn: fetchItems })
}

/** Sold items, for the Sold section. */
export function useSoldItems() {
  return useQuery({ queryKey: inventoryKeys.sold, queryFn: fetchSoldItems })
}

export function useItem(id: string) {
  return useQuery({
    queryKey: inventoryKeys.item(id),
    queryFn: () => fetchItem(id),
    enabled: id !== '',
  })
}

export function useCategories() {
  return useQuery({ queryKey: inventoryKeys.categories, queryFn: fetchCategories })
}

/**
 * Everything that could have changed when an item is created, edited, sold or
 * removed.
 *
 * Invalidating broadly is deliberate: an item moving between in-stock and sold
 * changes two lists plus the category list, and getting that subtly wrong shows
 * up as a stale grid - which is far more annoying than an extra request.
 */
function useInvalidateInventory() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: inventoryKeys.items })
    void queryClient.invalidateQueries({ queryKey: inventoryKeys.categories })
    void queryClient.invalidateQueries({ queryKey: ['image-urls'] })
  }
}

export type CreateItemInput = {
  draft: ItemDraft
  /** Already-uploaded photo paths, or `null` when no photo was taken. */
  photo: { fullPath: string; thumbPath: string } | null
}

export function useCreateItem() {
  const invalidate = useInvalidateInventory()

  return useMutation({
    mutationFn: async ({ draft, photo }: CreateItemInput) => {
      const created = await createItem(draft)
      if (photo) await saveItemImage(created.id, photo.fullPath, photo.thumbPath)
      return created
    },
    onSuccess: invalidate,
  })
}

export type UpdateItemInput = {
  id: string
  draft: ItemDraft
}

export function useUpdateItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, draft }: UpdateItemInput) => updateItem(id, draft),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.items })
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.item(variables.id) })
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.categories })
    },
  })
}

export type ReplacePhotoInput = {
  itemId: string
  image: ProcessedImage
}

/** Attaches a photo to an item that has none, or replaces the one it has. */
export function useReplacePhoto() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ itemId, image }: ReplacePhotoInput) => replaceItemPhoto(itemId, image),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.item(variables.itemId) })
    },
  })
}

export function useDeleteItem() {
  const invalidate = useInvalidateInventory()
  return useMutation({ mutationFn: (id: string) => deleteItem(id), onSuccess: invalidate })
}

export type SellItemInput = {
  itemId: string
  salePrice: number
  saleDate: string
}

/** Sells one item, from its own page. */
export function useSellItem() {
  const invalidate = useInvalidateInventory()

  return useMutation({
    mutationFn: ({ itemId, salePrice, saleDate }: SellItemInput) =>
      sellItem(itemId, salePrice, saleDate),
    onSuccess: invalidate,
  })
}

export type SellItemsInput = {
  entries: { itemId: string; salePrice: number }[]
  saleDate: string
}

/** Sells several items at once, from the Sell screen. */
export function useSellItems() {
  const invalidate = useInvalidateInventory()

  return useMutation({
    mutationFn: ({ entries, saleDate }: SellItemsInput) => sellItems(entries, saleDate),
    onSuccess: invalidate,
  })
}

export function useUnsellItem() {
  const invalidate = useInvalidateInventory()
  return useMutation({ mutationFn: (id: string) => unsellItem(id), onSuccess: invalidate })
}

/** Stable empty map, so components do not re-render on every fetch. */
const NO_URLS: Map<string, string> = new Map()

/**
 * Temporary viewing links for a page of items' photos.
 *
 * Every link needed is fetched in one request (`createSignedUrls` takes an
 * array) and cached for well under its own expiry, so simply opening the app
 * quietly refreshes them.
 */
export function useItemImageUrls(items: Item[] | undefined, variant: 'thumb' | 'full') {
  const paths = useMemo(() => {
    const unique = new Set<string>()
    for (const item of items ?? []) {
      const path = primaryImagePath(item, variant)
      if (path) unique.add(path)
    }
    return [...unique].sort()
  }, [items, variant])

  const query = useQuery({
    queryKey: inventoryKeys.imageUrls(variant, paths),
    queryFn: () => signedImageUrls(paths),
    enabled: paths.length > 0,
    staleTime: 1000 * 60 * 60 * 12,
  })

  return query.data ?? NO_URLS
}
