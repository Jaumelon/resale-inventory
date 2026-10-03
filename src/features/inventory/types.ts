export type ItemStatus = 'in_stock' | 'sold'

/** A stored photo for an item. Paths, never full URLs. */
export type ItemImage = {
  storage_path: string
  thumbnail_path: string | null
  position: number
}

/** The record of an item being sold. */
export type Sale = {
  sale_price: number
  sale_date: string
}

/** A row from the `items` table, with related rows when they were requested. */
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
  /**
   * The sale, once the item has been sold.
   *
   * Typed loosely on purpose: PostgREST returns an object for a to-one embed
   * but an array for a to-many one, and which it picks depends on how it reads
   * the foreign key. `saleOf()` in api.ts normalises both.
   */
  sales?: Sale | Sale[] | null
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
