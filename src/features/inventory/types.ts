export type ItemStatus = 'in_stock' | 'sold'

/** A stored photo for an item. Paths, never full URLs. */
export type ItemImage = {
  storage_path: string
  thumbnail_path: string | null
  position: number
}

/** A row from the `items` table, with its photos when they were requested. */
export type Item = {
  id: string
  title: string
  description: string | null
  category: string | null
  size: string | null
  brand: string | null
  cost: number | null
  asking_price: number | null
  purchase_date: string | null
  purchase_place: string | null
  status: ItemStatus
  created_at: string
  updated_at: string
  item_images?: ItemImage[]
}

/**
 * What the Add form collects.
 *
 * `status` and the timestamps are deliberately absent: the database supplies
 * them (a default of `in_stock`, and `now()`), so the client cannot get them
 * wrong.
 */
export type ItemDraft = {
  title: string
  description: string | null
  category: string | null
  size: string | null
  brand: string | null
  cost: number | null
  asking_price: number | null
  purchase_date: string | null
  purchase_place: string | null
}
