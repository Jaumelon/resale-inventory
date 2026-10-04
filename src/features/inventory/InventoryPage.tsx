import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { formatMoney } from '../../lib/format'
import { primaryImagePath } from './api'
import { useItemImageUrls, useItems } from './queries'
import type { Item } from './types'

type SortOrder = 'newest' | 'oldest' | 'price-high' | 'price-low'

const SORT_LABELS: Record<SortOrder, string> = {
  newest: 'Newest first',
  oldest: 'Longest in stock',
  'price-high': 'Price: high to low',
  'price-low': 'Price: low to high',
}

/**
 * The main grid of cards, backed by the real database.
 *
 * Search, filtering and sorting all happen in the browser over the
 * already-loaded items, so results update as you type with no network round
 * trip. If the inventory ever grows past a few thousand items this moves to the
 * server, at which point the grid also becomes virtualized (TanStack Virtual is
 * already installed).
 */
export function InventoryPage() {
  const items = useItems()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [size, setSize] = useState('')
  const [sort, setSort] = useState<SortOrder>('newest')

  // Signed links are fetched for everything loaded, not just what is visible,
  // so typing in the search box never triggers a new request.
  const imageUrls = useItemImageUrls(items.data, 'thumb')

  const allItems = useMemo(() => items.data ?? [], [items.data])

  const categories = useMemo(
    () => uniqueValues(allItems.map((item) => item.category), 'alpha'),
    [allItems],
  )
  const sizes = useMemo(
    () => uniqueValues(allItems.map((item) => item.size), 'natural'),
    [allItems],
  )

  const visible = useMemo(
    () => sortItems(filterItems(allItems, query, category, size), sort),
    [allItems, query, category, size, sort],
  )

  const hasItems = items.isSuccess && allItems.length > 0
  const hiddenByFilters = allItems.length - visible.length

  function clearFilters() {
    setQuery('')
    setCategory('')
    setSize('')
  }

  return (
    <section className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Inventory</h1>
          <p className="page__subtitle">
            {describeCount(items.data, visible.length, allItems.length)}
          </p>
        </div>
        <div className="page__head-actions">
          <Link to="/sell" className="button">
            Sell
          </Link>
          <Link to="/add" className="button button--primary">
            Add item
          </Link>
        </div>
      </header>

      {hasItems && (
        <div className="filters">
          <input
            className="field__input filters__search"
            type="search"
            placeholder="Search"
            aria-label="Search your inventory"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="filters__row">
            {categories.length > 0 && (
              <select
                className="field__input filters__select"
                aria-label="Filter by category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            )}

            {sizes.length > 0 && (
              <select
                className="field__input filters__select"
                aria-label="Filter by size"
                value={size}
                onChange={(event) => setSize(event.target.value)}
              >
                <option value="">All sizes</option>
                {sizes.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            )}

            <select
              className="field__input filters__select"
              aria-label="Sort order"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
            >
              {(Object.keys(SORT_LABELS) as SortOrder[]).map((value) => (
                <option key={value} value={value}>
                  {SORT_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {items.isPending && (
        <div className="app-loading app-loading--inline" role="status">
          <span className="app-loading__dot" aria-hidden="true" />
          <span>Loading your inventory…</span>
        </div>
      )}

      {items.isError && (
        <p className="notice notice--error" role="alert">
          Could not load your inventory: {items.error?.message ?? 'unknown error'}
        </p>
      )}

      {items.isSuccess && allItems.length === 0 && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true" />
          <h2 className="empty__title">No items yet</h2>
          <p className="empty__text">
            Add your first piece of stock and it will show up here.
          </p>
          <Link to="/add" className="button button--primary empty__action">
            Add your first item
          </Link>
        </div>
      )}

      {hasItems && visible.length === 0 && (
        <div className="empty">
          <h2 className="empty__title">Nothing matches</h2>
          <p className="empty__text">
            No items match those filters. Try fewer words, or clear them.
          </p>
          <button type="button" className="button empty__action" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      {visible.length > 0 && (
        <div className="grid">
          {visible.map((item) => {
            const path = primaryImagePath(item, 'thumb')
            const thumbnailUrl = path ? imageUrls.get(path) : undefined

            return (
              <Link
                key={item.id}
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className="card"
              >
                {thumbnailUrl ? (
                  <img
                    className="card__photo card__photo--image"
                    src={thumbnailUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="card__photo card__photo--pending" aria-hidden="true" />
                )}

                <div className="card__body">
                  <p className="card__title">{item.title}</p>
                  <p className="card__meta">
                    <span className="card__size">{item.size ?? item.category ?? '—'}</span>
                    <span className="card__price">
                      {formatMoney(item.asking_price) ?? '—'}
                    </span>
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {visible.length > 0 && hiddenByFilters > 0 && (
        <p className="filters__note">
          {hiddenByFilters} item{hiddenByFilters === 1 ? '' : 's'} hidden by your
          filters.{' '}
          <button type="button" className="linkbutton" onClick={clearFilters}>
            Show all
          </button>
        </p>
      )}
    </section>
  )
}

/**
 * The distinct values in use, in the order that makes sense for the field.
 *
 * "natural" sorts numbers the way a person would - 38 before 40 - and keeps
 * letters in alphabetical order alongside them, so shoe sizes and clothing
 * sizes can live in the same list without looking scrambled.
 */
function uniqueValues(
  values: (string | null)[],
  order: 'alpha' | 'natural',
): string[] {
  const seen = new Map<string, string>()

  for (const value of values) {
    const trimmed = value?.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) seen.set(key, trimmed)
  }

  const list = [...seen.values()]

  return order === 'natural'
    ? list.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    : list.sort((a, b) => a.localeCompare(b))
}

/**
 * Every word in the query must appear somewhere, in any order.
 *
 * So "pink wool skirt" finds "Wool skirt, pink striped", which is how people
 * actually search for clothes. Matching the query as one literal phrase - the
 * obvious first implementation - would find nothing.
 */
function filterItems(
  items: Item[],
  query: string,
  category: string,
  size: string,
): Item[] {
  const wantedCategory = category.trim().toLowerCase()
  const wantedSize = size.trim().toLowerCase()
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)

  return items.filter((item) => {
    if (
      wantedCategory !== '' &&
      (item.category ?? '').trim().toLowerCase() !== wantedCategory
    ) {
      return false
    }

    if (wantedSize !== '' && (item.size ?? '').trim().toLowerCase() !== wantedSize) {
      return false
    }

    if (tokens.length === 0) return true

    const haystack = [item.title, item.brand, item.size, item.category, item.description]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase()

    return tokens.every((token) => haystack.includes(token))
  })
}

function sortItems(items: Item[], order: SortOrder): Item[] {
  const sorted = [...items]

  switch (order) {
    case 'oldest':
      // Longest in stock first. Uses the purchase date, falling back to when
      // the item was logged for anything entered without one.
      return sorted.sort((a, b) => stockAgeKey(a).localeCompare(stockAgeKey(b)))
    case 'price-high':
      return sorted.sort((a, b) => (b.asking_price ?? -1) - (a.asking_price ?? -1))
    case 'price-low':
      return sorted.sort(
        (a, b) =>
          (a.asking_price ?? Number.MAX_SAFE_INTEGER) -
          (b.asking_price ?? Number.MAX_SAFE_INTEGER),
      )
    case 'newest':
    default:
      return sorted.sort((a, b) => b.created_at.localeCompare(a.created_at))
  }
}

/** A sortable date for "how long has this been sitting here". */
function stockAgeKey(item: Item): string {
  return item.purchase_date ?? item.created_at.slice(0, 10)
}

function describeCount(
  data: Item[] | undefined,
  visibleCount: number,
  totalCount: number,
): string {
  if (!data) return 'In stock'
  if (visibleCount === totalCount) return `${totalCount} in stock`
  return `${visibleCount} of ${totalCount} shown`
}
