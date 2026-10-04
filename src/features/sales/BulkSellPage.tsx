import { Link, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { formatMoney, parseAmount, todayIso } from '../../lib/format'
import { primaryImagePath } from '../inventory/api'
import { useItemImageUrls, useItems, useSellItems } from '../inventory/queries'
import type { Item } from '../inventory/types'

/**
 * Sell several things at once.
 *
 * Tap the things you sold, check the price on each, save.
 *
 * Each selected item gets its own price field rather than one price for the
 * batch, because a batch of sales almost never goes for the same figure. The
 * fields are pre-filled with the asking price, so the common case is: select,
 * glance, confirm - and only the ones that went for something different need
 * touching.
 */
export function BulkSellPage() {
  const items = useItems()
  const imageUrls = useItemImageUrls(items.data, 'thumb')
  const sell = useSellItems()
  const navigate = useNavigate()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [saleDate, setSaleDate] = useState(todayIso)
  const [error, setError] = useState<string | null>(null)

  const stock = useMemo(() => items.data ?? [], [items.data])
  const chosen = useMemo(
    () => stock.filter((item) => selected.has(item.id)),
    [stock, selected],
  )

  const missingPrice = chosen.some((item) => parseAmount(priceOf(item, prices)) === null)

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function selectAll() {
    setSelected(new Set(stock.map((item) => item.id)))
  }

  function clearSelection() {
    setSelected(new Set())
  }

  async function handleConfirm() {
    setError(null)

    const entries = chosen.map((item) => ({
      itemId: item.id,
      salePrice: parseAmount(priceOf(item, prices)),
    }))

    if (entries.some((entry) => entry.salePrice === null)) {
      setError('Every selected item needs a price before it can be sold.')
      return
    }

    try {
      await sell.mutateAsync({
        entries: entries.map((entry) => ({
          itemId: entry.itemId,
          salePrice: entry.salePrice as number,
        })),
        saleDate,
      })
      await navigate({ to: '/sold' })
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not record those sales.',
      )
    }
  }

  return (
    <section className="page">
      <Link to="/" className="backlink">
        <span aria-hidden="true">←</span> Cancel
      </Link>

      <header className="page__head">
        <h1 className="page__title">Sell items</h1>
        <p className="page__subtitle">
          Tap everything you sold, check the prices, then save.
        </p>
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

      {items.isSuccess && stock.length === 0 && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true" />
          <h2 className="empty__title">Nothing in stock</h2>
          <p className="empty__text">
            There is nothing to sell yet. Add an item first.
          </p>
        </div>
      )}

      {stock.length > 0 && (
        <>
          <div className="bulk-head">
            <label className="field">
              <span className="field__label">Sold on</span>
              <input
                className="field__input"
                type="date"
                value={saleDate}
                onChange={(event) => setSaleDate(event.target.value)}
              />
            </label>

            <div className="bulk-head__actions">
              <button type="button" className="button" onClick={selectAll}>
                Select all
              </button>
              <button
                type="button"
                className="button"
                onClick={clearSelection}
                disabled={selected.size === 0}
              >
                Clear
              </button>
            </div>
          </div>

          <ul className="pick-list">
            {stock.map((item) => {
              const isChosen = selected.has(item.id)
              const path = primaryImagePath(item, 'thumb')
              const thumbnailUrl = path ? imageUrls.get(path) : undefined

              return (
                <li key={item.id} className={isChosen ? 'pick pick--on' : 'pick'}>
                  <button
                    type="button"
                    className="pick__toggle"
                    aria-pressed={isChosen}
                    onClick={() => toggle(item.id)}
                  >
                    <span className="pick__check" aria-hidden="true">
                      {isChosen ? '✓' : ''}
                    </span>

                    {thumbnailUrl ? (
                      <img
                        className="pick__thumb"
                        src={thumbnailUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="pick__thumb pick__thumb--pending" aria-hidden="true" />
                    )}

                    <span className="pick__body">
                      <span className="pick__title">{item.title}</span>
                      <span className="pick__meta">
                        {item.size ?? item.category ?? '—'}
                        {item.asking_price === null
                          ? ''
                          : ` · asking ${formatMoney(item.asking_price)}`}
                      </span>
                    </span>
                  </button>

                  {isChosen && (
                    <label className="pick__price">
                      <span className="field__label">Sold for</span>
                      <input
                        className="field__input"
                        type="text"
                        inputMode="decimal"
                        placeholder="0,00"
                        value={priceOf(item, prices)}
                        onChange={(event) =>
                          setPrices((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                      />
                    </label>
                  )}
                </li>
              )
            })}
          </ul>

          {error && (
            <p className="notice notice--error" role="alert">
              {error}
            </p>
          )}

          {sell.isError && !error && (
            <p className="notice notice--error" role="alert">
              Could not record the sales: {sell.error?.message ?? 'unknown error'}
            </p>
          )}

          <div className="bulk-bar">
            <span className="bulk-bar__count">
              {chosen.length === 0
                ? 'Nothing selected'
                : `${chosen.length} item${chosen.length === 1 ? '' : 's'} selected`}
            </span>
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleConfirm()}
              disabled={chosen.length === 0 || sell.isPending || missingPrice}
            >
              {sell.isPending ? 'Saving…' : 'Mark as sold'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

/** The price typed for an item, or its asking price as the starting point. */
function priceOf(item: Item, prices: Record<string, string>): string {
  const typed = prices[item.id]
  if (typed !== undefined) return typed
  return item.asking_price === null ? '' : String(item.asking_price).replace('.', ',')
}
