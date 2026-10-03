import { Link, useParams } from '@tanstack/react-router'
import { useMemo } from 'react'

import { formatMoney } from '../../lib/format'
import { primaryImagePath } from './api'
import { useItem, useItemImageUrls } from './queries'

/** Full details for one item, read from the database. */
export function ItemDetailPage() {
  const { itemId } = useParams({ strict: false })
  const item = useItem(itemId ?? '')

  // The signing hook works on a list; here there is only ever one item, so its
  // link is fetched on its own.
  const single = useMemo(() => (item.data ? [item.data] : undefined), [item.data])
  const imageUrls = useItemImageUrls(single, 'full')

  const photoPath = item.data ? primaryImagePath(item.data, 'full') : null
  const photoUrl = photoPath ? imageUrls.get(photoPath) : undefined

  if (item.isPending) {
    return (
      <div className="app-loading app-loading--inline" role="status">
        <span className="app-loading__dot" aria-hidden="true" />
        <span>Loading…</span>
      </div>
    )
  }

  if (item.isError || !item.data) {
    return (
      <section className="page">
        <Link to="/" className="backlink">
          <span aria-hidden="true">←</span> Back to inventory
        </Link>
        <div className="empty">
          <h2 className="empty__title">
            {item.isError ? 'Could not load this item' : 'Item not found'}
          </h2>
          <p className="empty__text">
            {item.isError
              ? (item.error?.message ?? 'Unknown error')
              : 'It may have been deleted.'}
          </p>
        </div>
      </section>
    )
  }

  const data = item.data

  return (
    <section className="page">
      <Link to="/" className="backlink">
        <span aria-hidden="true">←</span> Back to inventory
      </Link>

      <article className="detail">
        {photoUrl ? (
          <img
            className="detail__photo card__photo--image"
            src={photoUrl}
            alt={data.title}
            decoding="async"
          />
        ) : (
          <div className="detail__photo card__photo--pending" aria-hidden="true" />
        )}

        <div className="detail__info">
          <p className="detail__eyebrow">
            {data.brand ?? data.category ?? 'Uncategorised'}
          </p>
          <h1 className="detail__title">{data.title}</h1>

          <div className="priceblock">
            <div className="priceblock__item">
              <span className="priceblock__label">Asking price</span>
              <span className="priceblock__value">
                {formatMoney(data.asking_price) ?? '—'}
              </span>
            </div>
            <div className="priceblock__item">
              <span className="priceblock__label">Cost</span>
              <span
                className={
                  data.cost === null
                    ? 'priceblock__value priceblock__value--empty'
                    : 'priceblock__value'
                }
              >
                {formatMoney(data.cost) ?? '—'}
              </span>
            </div>
          </div>

          <dl className="fields">
            <Field label="Size" value={data.size} />
            <Field label="Brand" value={data.brand} />
            <Field label="Category" value={data.category} />
            <Field label="Purchase date" value={data.purchase_date} />
            <Field label="Purchase place" value={data.purchase_place} />
            <Field
              label="Status"
              value={data.status === 'in_stock' ? 'In stock' : 'Sold'}
            />
          </dl>

          {data.description && (
            <p className="detail__description">{data.description}</p>
          )}

          <div className="actions">
            <button type="button" className="button button--primary" disabled>
              Mark as sold
            </button>
            <button type="button" className="button" disabled>
              Edit
            </button>
          </div>
          <p className="actions__hint">Both arrive in Phase 3.</p>
        </div>
      </article>
    </section>
  )
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="fields__row">
      <dt>{label}</dt>
      <dd className={value ? undefined : 'is-empty'}>{value ?? 'Not set'}</dd>
    </div>
  )
}
