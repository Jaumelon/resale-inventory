export type ItemStatus = 'in_stock' | 'sold'

/** A row from the `items` table. */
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
