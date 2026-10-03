import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { formatMoney } from '../../lib/format'
import { primaryImagePath } from './api'
import { useItemImageUrls, useItems } from './queries'
import type { Item } from './types'

/**
 * The main grid of cards, backed by the real database.
 *
 * Search and filtering happen in the browser over the already-loaded items, so
 * results update as you type with no network round trip. If the inventory ever
 * grows past a few thousand items this moves to the server, at which point the
 * grid also becomes virtualized (TanStack Virtual is already installed).
 */
export function InventoryPage() {
  const items = useItems()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')

  // Signed links are fetched for everything loaded, not just what is visible,
  // so typing in the search box never triggers a new request.
  const imageUrls = useItemImageUrls(items.data, 'thumb')

  const allItems = useMemo(() => items.data ?? [], [items.data])

  const categories = useMemo(() => collectCategories(allItems), [allItems])

  const visible = useMemo(
    () => filterItems(allItems, query, category),
    [allItems, query, category],
  )

  const hasItems = items.isSuccess && allItems.length > 0

  function clearFilters() {
    setQuery('')
    setCategory('')
  }

  return (
    <section className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Inventory</h1>
          <p className="page__subtitle">{describeCount(items.data, visible.length, allItems.length)}</p>
        </div>
        <Link to="/add" className="button button--primary">
          Add item
        </Link>
      </header>

      {hasItems && (
        <div className="filters">
          <input
            className="field__input filters__search"
            type="search"
            placeholder="Search title, brand, size…"
            aria-label="Search your inventory"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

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
            No items match “{query.trim()}”
            {category ? ` in ${category}` : ''}. Try another word, or clear the filters.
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
    </section>
  )
}

/** Category names in use, deduplicated case-insensitively. */
function collectCategories(items: Item[]): string[] {
  const seen = new Map<string, string>()

  for (const item of items) {
    const value = item.category?.trim()
    if (!value) continue
    const key = value.toLowerCase()
    if (!seen.has(key)) seen.set(key, value)
  }

  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

function filterItems(items: Item[], query: string, category: string): Item[] {
  const needle = query.trim().toLowerCase()
  const wantedCategory = category.trim().toLowerCase()

  return items.filter((item) => {
    if (
      wantedCategory !== '' &&
      (item.category ?? '').trim().toLowerCase() !== wantedCategory
    ) {
      return false
    }

    if (needle === '') return true

    const haystack = [item.title, item.description, item.brand, item.size, item.category]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase()

    return haystack.includes(needle)
  })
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
