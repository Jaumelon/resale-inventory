import { Link } from '@tanstack/react-router'

import { PLACEHOLDER_ITEMS } from './placeholderItems'

/**
 * The main grid of cards.
 *
 * For 500-2,000 real items this becomes a virtualized grid (TanStack Virtual is
 * already installed) so only the visible cards are mounted. With eight
 * placeholders a plain CSS grid is plenty, so the switcheroo is deferred to
 * Phase 1, where it can be tuned against real data.
 */
export function InventoryPage() {
  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Inventory</h1>
        <p className="page__subtitle">In stock</p>
      </header>

      <p className="notice">
        <strong>Phase 0A preview.</strong> These cards are placeholders so you can
        judge the layout. Real items, photos, tags and search arrive in Phase 1.
      </p>

      <div className="grid">
        {PLACEHOLDER_ITEMS.map((item) => (
          <Link
            key={item.id}
            to="/items/$itemId"
            params={{ itemId: item.id }}
            className="card"
          >
            <div className={`card__photo photo-tone-${item.tone}`} aria-hidden="true" />
            <div className="card__body">
              <p className="card__title">{item.title}</p>
              <p className="card__meta">
                <span className="card__size">{item.size}</span>
                <span className="card__price">€{item.askingPrice}</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
