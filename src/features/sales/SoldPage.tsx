import { Link } from '@tanstack/react-router'

import { formatMoney } from '../../lib/format'
import { primaryImagePath, profitOf, saleOf } from '../inventory/api'
import { useItemImageUrls, useSoldItems, useUnsellItem } from '../inventory/queries'

/**
 * Everything you have sold.
 *
 * A list rather than a card grid: this is a record of what happened, and you
 * read it by the numbers - what it went for, what you made - more than by the
 * photo.
 */
export function SoldPage() {
  const sold = useSoldItems()
  const unsell = useUnsellItem()
  const imageUrls = useItemImageUrls(sold.data, 'thumb')

  const items = sold.data ?? []
  const totalRevenue = items.reduce((sum, item) => sum + (saleOf(item)?.sale_price ?? 0), 0)
  const profits = items.map(profitOf).filter((value): value is number => value !== null)
  const totalProfit = profits.reduce((sum, value) => sum + value, 0)

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Sold</h1>
        <p className="page__subtitle">
          {sold.data
            ? items.length === 1
              ? '1 item sold'
              : `${items.length} items sold`
            : 'Items you have sold'}
        </p>
      </header>

      {sold.isPending && (
        <div className="app-loading app-loading--inline" role="status">
          <span className="app-loading__dot" aria-hidden="true" />
          <span>Loading…</span>
        </div>
      )}

      {sold.isError && (
        <p className="notice notice--error" role="alert">
          Could not load your sales: {sold.error?.message ?? 'unknown error'}
        </p>
      )}

      {sold.isSuccess && items.length === 0 && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true" />
          <h2 className="empty__title">Nothing sold yet</h2>
          <p className="empty__text">
            Open an item and tap “Mark as sold” when it goes. It moves here, and
            leaves your in-stock list.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="totals">
            <div className="totals__item">
              <span className="totals__label">Revenue</span>
              <span className="totals__value">{formatMoney(totalRevenue) ?? '—'}</span>
            </div>
            <div className="totals__item">
              <span className="totals__label">Profit</span>
              <span
                className={
                  totalProfit >= 0
                    ? 'totals__value'
                    : 'totals__value totals__value--negative'
                }
              >
                {profits.length > 0 ? formatMoney(totalProfit) : '—'}
              </span>
            </div>
          </div>

          <ul className="sold-list">
            {items.map((item) => {
              const sale = saleOf(item)
              const profit = profitOf(item)
              const path = primaryImagePath(item, 'thumb')
              const thumbnailUrl = path ? imageUrls.get(path) : undefined

              return (
                <li key={item.id} className="sold-row">
                  <Link
                    to="/items/$itemId"
                    params={{ itemId: item.id }}
                    className="sold-row__link"
                  >
                    {thumbnailUrl ? (
                      <img
                        className="sold-row__thumb"
                        src={thumbnailUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="sold-row__thumb sold-row__thumb--pending" aria-hidden="true" />
                    )}

                    <span className="sold-row__body">
                      <span className="sold-row__title">{item.title}</span>
                      <span className="sold-row__meta">
                        {sale ? formatMoney(sale.sale_price) : '—'}
                        {sale ? ` · ${sale.sale_date}` : ''}
                        {profit !== null
                          ? ` · ${profit >= 0 ? '+' : ''}${formatMoney(profit)}`
                          : ''}
                      </span>
                    </span>
                  </Link>

                  <button
                    type="button"
                    className="button sold-row__undo"
                    onClick={() => void unsell.mutateAsync(item.id)}
                    disabled={unsell.isPending}
                  >
                    Undo
                  </button>
                </li>
              )
            })}
          </ul>

          <p className="totals__note">
            Profit is the sale price minus what you paid. Items with no cost
            recorded are left out of the total.
          </p>
        </>
      )}

      {unsell.isError && (
        <p className="notice notice--error" role="alert">
          Could not move that item back: {unsell.error?.message ?? 'unknown error'}
        </p>
      )}
    </section>
  )
}
