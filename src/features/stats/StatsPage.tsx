import { useMemo } from 'react'

import { formatMoney } from '../../lib/format'
import { profitOf, saleOf } from '../inventory/api'
import { useItems, useSoldItems } from '../inventory/queries'
import type { Item } from '../inventory/types'

type CategoryStat = {
  category: string
  soldCount: number
  averageProfit: number | null
  averageDays: number | null
}

type Stats = {
  stockCount: number
  costTiedUp: number | null
  askingTotal: number | null
  averageAsking: number | null
  medianAsking: number | null
  soldCount: number
  revenue: number
  profitTotal: number | null
  averageProfit: number | null
  profitItemsWithoutCost: number
  averageDaysToSell: number | null
  categories: CategoryStat[]
}

/**
 * Everything the app can honestly say about your stock and your sales.
 *
 * Every figure is derived on the fly from items and sales. Nothing is stored,
 * so there are no stale totals to drift out of sync.
 *
 * Items with no cost recorded are excluded from profit figures - treating a
 * missing cost as zero would report a 100% margin on something you may have
 * paid a lot for. The count of such items is shown so the omission is visible
 * rather than silent.
 */
export function StatsPage() {
  const stock = useItems()
  const sold = useSoldItems()

  const inStock = useMemo(() => stock.data ?? [], [stock.data])
  const soldItems = useMemo(() => sold.data ?? [], [sold.data])

  const stats = useMemo(() => computeStats(inStock, soldItems), [inStock, soldItems])

  const loading = stock.isPending || sold.isPending
  const failed = stock.isError || sold.isError
  const empty = stock.isSuccess && sold.isSuccess && inStock.length === 0 && soldItems.length === 0

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Stats</h1>
        <p className="page__subtitle">What your inventory is doing</p>
      </header>

      {loading && (
        <div className="app-loading app-loading--inline" role="status">
          <span className="app-loading__dot" aria-hidden="true" />
          <span>Working it out…</span>
        </div>
      )}

      {failed && (
        <p className="notice notice--error" role="alert">
          Could not load your data:{' '}
          {stock.error?.message ?? sold.error?.message ?? 'unknown error'}
        </p>
      )}

      {empty && (
        <div className="empty">
          <div className="empty__art" aria-hidden="true" />
          <h2 className="empty__title">Nothing to measure yet</h2>
          <p className="empty__text">
            Add some items, and mark a few as sold. The numbers appear once
            there is something to count.
          </p>
        </div>
      )}

      {!loading && !failed && !empty && (
        <>
          <section className="stat-section">
            <h2 className="stat-section__title">In stock right now</h2>
            <div className="stat-grid">
              <Stat label="Items" value={String(stats.stockCount)} />
              <Stat
                label="Paid so far"
                value={formatMoney(stats.costTiedUp) ?? '—'}
                note="Total of the cost prices of everything still in stock."
              />
              <Stat
                label="If it all sells"
                value={formatMoney(stats.askingTotal) ?? '—'}
                note="Total of the asking prices currently listed."
              />
              <Stat
                label="Average asking"
                value={formatMoney(stats.averageAsking) ?? '—'}
              />
              <Stat
                label="Median asking"
                value={formatMoney(stats.medianAsking) ?? '—'}
                note="Half your stock is listed above this, half below. Less distorted by one expensive piece than the average."
              />
            </div>
          </section>

          <section className="stat-section">
            <h2 className="stat-section__title">Sales</h2>
            <div className="stat-grid">
              <Stat label="Items sold" value={String(stats.soldCount)} />
              <Stat label="Revenue" value={formatMoney(stats.revenue) ?? '—'} />
              <Stat
                label="Profit"
                value={formatMoney(stats.profitTotal) ?? '—'}
                note={
                  stats.profitItemsWithoutCost > 0
                    ? `${stats.profitItemsWithoutCost} sold item${stats.profitItemsWithoutCost === 1 ? '' : 's'} had no cost recorded and ${stats.profitItemsWithoutCost === 1 ? 'is' : 'are'} left out.`
                    : 'Sale price minus cost, across everything sold.'
                }
              />
              <Stat
                label="Average profit"
                value={formatMoney(stats.averageProfit) ?? '—'}
                note="Per item sold, not per item listed."
              />
              <Stat
                label="Average time to sell"
                value={
                  stats.averageDaysToSell === null
                    ? '—'
                    : `${Math.round(stats.averageDaysToSell)} days`
                }
                note="From the purchase date to the sale date."
              />
            </div>
          </section>

          {stats.categories.length > 0 && (
            <section className="stat-section">
              <h2 className="stat-section__title">By category</h2>
              <p className="stat-section__note">
                Categories you have sold from. Average profit is per item sold.
              </p>

              <div className="stat-table">
                <div className="stat-table__head">
                  <span>Category</span>
                  <span>Sold</span>
                  <span>Avg profit</span>
                  <span>Avg days</span>
                </div>

                {stats.categories.map((row) => (
                  <div className="stat-table__row" key={row.category}>
                    <span className="stat-table__name">{row.category}</span>
                    <span>{row.soldCount}</span>
                    <span
                      className={
                        row.averageProfit !== null && row.averageProfit < 0
                          ? 'is-negative'
                          : undefined
                      }
                    >
                      {formatMoney(row.averageProfit) ?? '—'}
                    </span>
                    <span>
                      {row.averageDays === null ? '—' : Math.round(row.averageDays)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="stat-section__note">
                Categories with no sales are not listed — there is no profit to
                average yet.
              </p>
            </section>
          )}

          <p className="stat-section__note">
            Profit counts only items you have sold. Stock you are still holding
            has no profit yet, however promising it looks.
          </p>
        </>
      )}
    </section>
  )
}

function Stat({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note?: string
}) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      {note && <span className="stat__note">{note}</span>}
    </div>
  )
}

function computeStats(inStock: Item[], soldItems: Item[]): Stats {
  const stockCosts = numbers(inStock.map((item) => item.cost))
  const stockAsking = numbers(inStock.map((item) => item.asking_price))

  const soldProfits = numbers(soldItems.map(profitOf))
  const soldWithoutCost = soldItems.filter((item) => item.cost === null).length

  const daysToSell = numbers(
    soldItems.map((item) => {
      const sale = saleOf(item)
      if (!sale || !item.purchase_date) return null
      return daysBetween(item.purchase_date, sale.sale_date)
    }),
  )

  return {
    stockCount: inStock.length,
    costTiedUp: stockCosts.length > 0 ? sum(stockCosts) : null,
    askingTotal: stockAsking.length > 0 ? sum(stockAsking) : null,
    averageAsking: mean(stockAsking),
    medianAsking: median(stockAsking),
    soldCount: soldItems.length,
    revenue: sum(soldItems.map((item) => saleOf(item)?.sale_price ?? 0)),
    profitTotal: soldProfits.length > 0 ? sum(soldProfits) : null,
    averageProfit: mean(soldProfits),
    profitItemsWithoutCost: soldWithoutCost,
    averageDaysToSell: mean(daysToSell),
    categories: computeCategories(soldItems),
  }
}

/**
 * One row per category that has actually sold something.
 *
 * Grouped case-insensitively so "Shoes" and "shoes" are one row, displaying
 * whichever spelling was used first.
 */
function computeCategories(soldItems: Item[]): CategoryStat[] {
  const groups = new Map<string, { name: string; items: Item[] }>()

  for (const item of soldItems) {
    const name = item.category?.trim() || 'Uncategorised'
    const key = name.toLowerCase()
    const existing = groups.get(key)
    if (existing) existing.items.push(item)
    else groups.set(key, { name, items: [item] })
  }

  return [...groups.values()]
    .map((group) => ({
      category: group.name,
      soldCount: group.items.length,
      averageProfit: mean(numbers(group.items.map(profitOf))),
      averageDays: mean(
        numbers(
          group.items.map((item) => {
            const sale = saleOf(item)
            if (!sale || !item.purchase_date) return null
            return daysBetween(item.purchase_date, sale.sale_date)
          }),
        ),
      ),
    }))
    .sort((a, b) => b.soldCount - a.soldCount || a.category.localeCompare(b.category))
}

function numbers(values: (number | null)[]): number[] {
  return values.filter((value): value is number => value !== null)
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null
  return sum(values) / values.length
}

function median(values: number[]): number | null {
  if (values.length === 0) return null

  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

function daysBetween(from: string, to: string): number | null {
  const start = Date.parse(from)
  const end = Date.parse(to)
  if (Number.isNaN(start) || Number.isNaN(end)) return null
  return Math.round((end - start) / 86_400_000)
}
