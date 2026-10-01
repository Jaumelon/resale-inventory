import { Link, useParams } from '@tanstack/react-router'

import { PLACEHOLDER_ITEMS } from './placeholderItems'

/**
 * Full details for one item.
 *
 * The field list mirrors the agreed data model, so the shape of the real thing
 * is visible now even though most values are empty. `strict: false` keeps this
 * decoupled from the route definition while the schema is still in flux.
 */
export function ItemDetailPage() {
  const { itemId } = useParams({ strict: false })
  const item = PLACEHOLDER_ITEMS.find((candidate) => candidate.id === itemId)

  return (
    <section className="page">
      <Link to="/" className="backlink">
        <span aria-hidden="true">←</span> Back to inventory
      </Link>

      <article className="detail">
        <div
          className={`detail__photo photo-tone-${item?.tone ?? 1}`}
          aria-hidden="true"
        />

        <div className="detail__info">
          <p className="detail__eyebrow">{item?.brand ?? 'Unknown brand'}</p>
          <h1 className="detail__title">{item?.title ?? 'Item not found'}</h1>

          <div className="priceblock">
            <div className="priceblock__item">
              <span className="priceblock__label">Asking price</span>
              <span className="priceblock__value">
                {item ? `€${item.askingPrice}` : '—'}
              </span>
            </div>
            <div className="priceblock__item">
              <span className="priceblock__label">Cost</span>
              <span className="priceblock__value priceblock__value--empty">—</span>
            </div>
          </div>

          <dl className="fields">
            <div className="fields__row">
              <dt>Size</dt>
              <dd>{item?.size ?? '—'}</dd>
            </div>
            <div className="fields__row">
              <dt>Category</dt>
              <dd className="is-empty">Not set</dd>
            </div>
            <div className="fields__row">
              <dt>Purchase date</dt>
              <dd className="is-empty">Not set</dd>
            </div>
            <div className="fields__row">
              <dt>Purchase place</dt>
              <dd className="is-empty">Not set</dd>
            </div>
            <div className="fields__row">
              <dt>Tags</dt>
              <dd className="is-empty">None yet</dd>
            </div>
            <div className="fields__row">
              <dt>Status</dt>
              <dd>
                <span className="badge">In stock</span>
              </dd>
            </div>
          </dl>

          <div className="actions">
            <button type="button" className="button button--primary" disabled>
              Mark as sold
            </button>
            <button type="button" className="button" disabled>
              Edit
            </button>
          </div>
          <p className="actions__hint">
            Buttons are inert for now — the Sold flow lands in Phase 3.
          </p>
        </div>
      </article>
    </section>
  )
}
