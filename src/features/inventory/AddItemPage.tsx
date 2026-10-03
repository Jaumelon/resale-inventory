import { Link, useNavigate } from '@tanstack/react-router'
import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useState } from 'react'

import { CategoryInput } from '../../components/CategoryInput'
import { blankToNull, formatMoney, parseAmount, todayIso } from '../../lib/format'
import { processImage } from '../../lib/image'
import type { ProcessedImage } from '../../lib/image'
import { useCategories, useCreateItem } from './queries'
import { newPhotoKey, uploadItemPhoto } from './storage'
import type { ItemDraft } from './types'

type StagedPhoto = {
  image: ProcessedImage
  previewUrl: string
}

/**
 * Add an item, with a photo taken straight from the camera.
 *
 * Built mobile-first: full-width fields at 16px (smaller text makes iOS zoom
 * the whole page), a numeric keypad for prices, and the purchase date already
 * filled with today because stock is usually logged as it is bought.
 *
 * The photo is compressed in the browser before it is uploaded, so an 8 MB
 * iPhone photo becomes roughly 150 KB.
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

  const [staged, setStaged] = useState<StagedPhoto | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Release the preview blob when it is replaced or the page is left, otherwise
  // the memory is held for the lifetime of the tab.
  useEffect(() => {
    return () => {
      if (staged) URL.revokeObjectURL(staged.previewUrl)
    }
  }, [staged])

  const costValue = parseAmount(cost)
  const askingValue = parseAmount(askingPrice)
  const profit = costValue !== null && askingValue !== null ? askingValue - costValue : null
  const saving = busy !== null

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Clear the input so choosing the same file again still fires a change.
    event.target.value = ''
    if (!file) return

    setPhotoError(null)
    setBusy('Compressing photo…')

    try {
      const image = await processImage(file)
      setStaged({ image, previewUrl: URL.createObjectURL(image.full) })
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : 'That photo could not be processed.',
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (title.trim() === '') return

    setSaveError(null)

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

    try {
      let photo: { fullPath: string; thumbPath: string } | null = null

      if (staged) {
        setBusy('Uploading photo…')
        // Uploaded before the item is created, so a failed upload leaves no
        // half-made record behind.
        photo = await uploadItemPhoto(newPhotoKey(), staged.image)
      }

      setBusy('Saving…')
      const created = await createItem.mutateAsync({ draft, photo })
      await navigate({ to: '/items/$itemId', params: { itemId: created.id } })
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Something went wrong while saving.',
      )
      setBusy(null)
    }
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
        <div className="field">
          <span className="field__label">Photo</span>
          <div className="photo-field">
            {staged ? (
              <div className="photo-field__preview">
                <img src={staged.previewUrl} alt="The photo you selected" />
              </div>
            ) : (
              <div className="photo-field__empty">No photo yet</div>
            )}

            <div className="photo-field__actions">
              <label className="button">
                {staged ? 'Replace photo' : 'Add photo'}
                <input
                  className="photo-field__input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={saving}
                />
              </label>

              {staged && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setStaged(null)}
                  disabled={saving}
                >
                  Remove
                </button>
              )}
            </div>

            {photoError && (
              <p className="notice notice--error" role="alert">
                {photoError}
              </p>
            )}
          </div>
        </div>

        <label className="field">
          <span className="field__label">Title</span>
          <input
            className="field__input"
            type="text"
            name="title"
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

        {saveError && (
          <p className="notice notice--error" role="alert">
            Could not save: {saveError}
          </p>
        )}

        <div className="form__actions">
          <button
            className="button button--primary"
            type="submit"
            disabled={saving || title.trim() === ''}
          >
            {busy ?? 'Save item'}
          </button>
        </div>
      </form>
    </section>
  )
}
