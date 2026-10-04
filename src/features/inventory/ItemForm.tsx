import type { FormEvent, ReactNode } from 'react'
import { useState } from 'react'

import { CategoryInput } from '../../components/CategoryInput'
import { blankToNull, formatMoney, parseAmount } from '../../lib/format'
import { useCategories } from './queries'
import type { ItemDraft } from './types'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

type ItemFormProps = {
  /** The values to start from. */
  initial: ItemDraft
  submitLabel: string
  /** Shown on the submit button while saving, e.g. "Saving…". */
  busyLabel?: string
  busy?: boolean
  error?: string | null
  onSubmit: (draft: ItemDraft) => void
  /** Rendered above the fields - the Add flow puts its photo picker here. */
  leading?: ReactNode
}

/**
 * The item fields, shared by Add and Edit.
 *
 * One component rather than two near-identical ones: these fields will keep
 * changing, and a second copy would quietly fall behind the first.
 */
export function ItemForm({
  initial,
  submitLabel,
  busyLabel,
  busy = false,
  error,
  onSubmit,
  leading,
}: ItemFormProps) {
  const categories = useCategories()

  const [title, setTitle] = useState(initial.title)
  const [category, setCategory] = useState(initial.category ?? '')
  const [size, setSize] = useState(initial.size ?? '')
  const [brand, setBrand] = useState(initial.brand ?? '')
  const [cost, setCost] = useState(toInput(initial.cost))
  const [askingPrice, setAskingPrice] = useState(toInput(initial.asking_price))

  // Only the month and year are asked for, because the day is never useful for
  // a purchase - you know it was "sometime in March", not the 12th.
  const [month, setMonth] = useState(initial.purchase_date?.slice(5, 7) ?? '')
  const [year, setYear] = useState(initial.purchase_date?.slice(0, 4) ?? '')

  const [purchasePlace, setPurchasePlace] = useState(initial.purchase_place ?? '')
  const [description, setDescription] = useState(initial.description ?? '')

  const costValue = parseAmount(cost)
  const askingValue = parseAmount(askingPrice)
  const profit = costValue !== null && askingValue !== null ? askingValue - costValue : null

  function resolvePurchaseDate(): string | null {
    if (month === '' || year === '') return null

    const original = initial.purchase_date

    // If the month and year were not touched, keep the exact original date.
    // Without this, editing an item would silently reset a recorded day to the
    // 1st, quietly shifting every "days to sell" figure that used it.
    if (original && original.slice(0, 4) === year && original.slice(5, 7) === month) {
      return original
    }

    // First of the month: the database column is a real date, so a month and
    // year have to be stored as something, and the 1st is the honest choice.
    return `${year}-${month}-01`
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (title.trim() === '') return

    onSubmit({
      title: title.trim(),
      description: blankToNull(description),
      category: blankToNull(category),
      size: blankToNull(size),
      brand: blankToNull(brand),
      cost: costValue,
      asking_price: askingValue,
      purchase_date: resolvePurchaseDate(),
      purchase_place: blankToNull(purchasePlace),
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {leading}

      <label className="field">
        <span className="field__label">Title</span>
        <input
          className="field__input"
          type="text"
          name="title"
          required
          placeholder="e.g. Pink stripe wool skirt, M"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <span className="field__hint">
          Everything you would search for: colour, fabric, type, size.
        </span>
      </label>

      <div className="field">
        <span className="field__label">Category</span>
        <CategoryInput
          value={category}
          onChange={setCategory}
          suggestions={categories.data ?? []}
        />
      </div>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Size</span>
          <input
            className="field__input"
            type="text"
            placeholder="M"
            value={size}
            onChange={(event) => setSize(event.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Brand</span>
          <input
            className="field__input"
            type="text"
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
          />
        </label>
      </div>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Cost</span>
          <input
            className="field__input"
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Asking price</span>
          <input
            className="field__input"
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={askingPrice}
            onChange={(event) => setAskingPrice(event.target.value)}
          />
        </label>
      </div>

      {profit !== null && (
        <p className={profit >= 0 ? 'profit profit--good' : 'profit profit--bad'}>
          Margin at asking price: <strong>{formatMoney(profit)}</strong>
        </p>
      )}

      <div className="form__row">
        <div className="field">
          <span className="field__label">Purchase date</span>
          <div className="field__pair">
            <select
              className="field__input"
              aria-label="Purchase month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            >
              <option value="">Month</option>
              {MONTHS.map((name, index) => {
                const value = String(index + 1).padStart(2, '0')
                return (
                  <option key={value} value={value}>
                    {name}
                  </option>
                )
              })}
            </select>

            <select
              className="field__input"
              aria-label="Purchase year"
              value={year}
              onChange={(event) => setYear(event.target.value)}
            >
              <option value="">Year</option>
              {yearOptions().map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="field">
          <span className="field__label">Purchase place</span>
          <input
            className="field__input"
            type="text"
            placeholder="e.g. Vinted"
            value={purchasePlace}
            onChange={(event) => setPurchasePlace(event.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          className="field__input field__input--area"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}

      <div className="form__actions">
        <button
          className="button button--primary"
          type="submit"
          disabled={busy || title.trim() === ''}
        >
          {busy ? (busyLabel ?? 'Saving…') : submitLabel}
        </button>
      </div>
    </form>
  )
}

/** A blank set of fields, with the purchase month set to the current month. */
export function blankDraft(): ItemDraft {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')

  return {
    title: '',
    description: null,
    category: null,
    size: null,
    brand: null,
    cost: null,
    asking_price: null,
    purchase_date: `${now.getFullYear()}-${month}-01`,
    purchase_place: null,
  }
}

/** The current year and the ten before it, newest first. */
function yearOptions(): string[] {
  const current = new Date().getFullYear()
  const years: string[] = []

  for (let year = current; year >= current - 10; year -= 1) {
    years.push(String(year))
  }

  return years
}

/** Numbers become the comma form a Spanish keyboard expects. */
function toInput(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',')
}
