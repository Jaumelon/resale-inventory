import { Link, useNavigate } from '@tanstack/react-router'
import type { FormEvent } from 'react'
import { useState } from 'react'

import { CategoryInput } from '../../components/CategoryInput'
import { blankToNull, formatMoney, parseAmount, todayIso } from '../../lib/format'
import { useCategories, useCreateItem } from './queries'
import type { ItemDraft } from './types'

/**
 * Add an item.
 *
 * Built mobile-first: every field is full-width with a 16px font (smaller text
 * makes iOS zoom the whole page), prices use a numeric keypad, and the date
 * defaults to today because items are usually logged as they are bought.
 */
export function AddItemPage() {
  const navigate = useNavigate()
  const categories = useCategories()
  const createItem = useCreateItem()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [size, setSize] = useState('')
  const [brand, setBrand] = useState('')
  const [cost, setCost] = useState('')
  const [askingPrice, setAskingPrice] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(todayIso)
  const [purchasePlace, setPurchasePlace] = useState('')
  const [description, setDescription] = useState('')

  const costValue = parseAmount(cost)
  const askingValue = parseAmount(askingPrice)
  const profit = costValue !== null && askingValue !== null ? askingValue - costValue : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (title.trim() === '') return

    const draft: ItemDraft = {
      title: title.trim(),
      description: blankToNull(description),
      category: blankToNull(category),
      size: blankToNull(size),
      brand: blankToNull(brand),
      cost: costValue,
      asking_price: askingValue,
      purchase_date: purchaseDate === '' ? null : purchaseDate,
      purchase_place: blankToNull(purchasePlace),
    }

    const created = await createItem.mutateAsync(draft)
    await navigate({ to: '/items/$itemId', params: { itemId: created.id } })
  }

  return (
    <section className="page">
      <Link to="/" className="backlink">
        <span aria-hidden="true">←</span> Cancel
      </Link>

      <header className="page__head">
        <h1 className="page__title">Add item</h1>
        <p className="page__subtitle">Only the title is required.</p>
      </header>

      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field__label">Title</span>
          <input
            className="field__input"
            type="text"
            name="title"
            autoFocus
            required
            placeholder="e.g. Levi's 501 straight jeans"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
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
          <label className="field">
            <span className="field__label">Purchase date</span>
            <input
              className="field__input"
              type="date"
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
            />
          </label>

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

        {createItem.isError && (
          <p className="notice notice--error" role="alert">
            Could not save: {createItem.error?.message ?? 'unknown error'}
          </p>
        )}

        <div className="form__actions">
          <button
            className="button button--primary"
            type="submit"
            disabled={createItem.isPending || title.trim() === ''}
          >
            {createItem.isPending ? 'Saving…' : 'Save item'}
          </button>
        </div>

        <p className="form__hint">Photos come next — this step saves the details.</p>
      </form>
    </section>
  )
}
