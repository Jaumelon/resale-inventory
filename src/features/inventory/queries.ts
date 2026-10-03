import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createItem, fetchCategories, fetchItem, fetchItems } from './api'
import type { ItemDraft } from './types'

export const inventoryKeys = {
  items: ['items'] as const,
  item: (id: string) => ['items', id] as const,
  categories: ['categories'] as const,
}

export function useItems() {
  return useQuery({ queryKey: inventoryKeys.items, queryFn: fetchItems })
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

export function useCreateItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (draft: ItemDraft) => createItem(draft),
    onSuccess: () => {
      // The new item changes the grid, and may introduce a new category.
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.items })
      void queryClient.invalidateQueries({ queryKey: inventoryKeys.categories })
    },
  })
}
