import { Link } from '@tanstack/react-router'

import { formatMoney } from '../../lib/format'
import { primaryImagePath } from './api'
import { useItemImageUrls, useItems } from './queries'

/**
 * The main grid of cards, backed by the real database.
 *
 * Cards use the small thumbnail (a few KB each) rather than the full photo, so
 * scrolling stays fast and egress stays inside the free tier. Every signed link
 * needed for the page is fetched in a single request.
 *
 * For 500-2,000 items this becomes a virtualized grid (TanStack Virtual is
 * already installed) so only the visible cards are mounted.
 */
export function InventoryPage() {
  const items = useItems()
  const imageUrls = useItemImageUrls(items.data, 'thumb')

  return (
    <section className="page">
      <header className="page__head page__head--row">
        <div>
          <h1 className="page__title">Inventory</h1>
          <p className="page__subtitle">
            {items.data ? `${items.data.length} in stock` : 'In stock'}
          </p>
        </div>
        <Link to="/add" className="button button--primary">
          Add item
        </Link>
      </header>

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

      {items.isSuccess && items.data.length === 0 && (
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

      {items.isSuccess && items.data.length > 0 && (
        <div className="grid">
          {items.data.map((item) => {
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
