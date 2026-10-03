import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { useMemo, useState } from 'react'

import { PhotoPicker } from '../../components/PhotoPicker'
import type { StagedPhoto } from '../../components/PhotoPicker'
import { formatMoney, parseAmount, todayIso } from '../../lib/format'
import { primaryImagePath, profitOf, saleOf } from './api'
import {
  useDeleteItem,
  useItem,
  useItemImageUrls,
  useReplacePhoto,
  useSellItem,
  useUnsellItem,
} from './queries'

/** Full details for one item, read from the database. */
export function ItemDetailPage() {
  const { itemId } = useParams({ strict: false })
  const id = itemId ?? ''
  const navigate = useNavigate()

  const item = useItem(id)
  const replacePhoto = useReplacePhoto()
  const removeItem = useDeleteItem()
  const sell = useSellItem()
  const unsell = useUnsellItem()

  const [staged, setStaged] = useState<StagedPhoto | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [selling, setSelling] = useState(false)
  const [salePrice, setSalePrice] = useState('')
  const [saleDate, setSaleDate] = useState(todayIso)

  // The signing hook works on a list; here there is only ever one item.
  const single = useMemo(() => (item.data ? [item.data] : undefined), [item.data])
  const imageUrls = useItemImageUrls(single, 'full')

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
  const sale = saleOf(data)
  const profit = profitOf(data)
  const isSold = data.status === 'sold'

  const savedPath = primaryImagePath(data, 'full')
  const savedPhotoUrl = savedPath ? imageUrls.get(savedPath) : undefined

  // While a new photo is staged, show that instead of the saved one, so the
  // user sees exactly what they are about to save.
  const displayUrl = staged?.previewUrl ?? savedPhotoUrl

  const typedSalePrice = parseAmount(salePrice)
  const pendingProfit =
    typedSalePrice !== null && data.cost !== null ? typedSalePrice - data.cost : null

  function openSellForm() {
    // Prefilled with the asking price: most things sell for what you asked, so
    // the common case needs no typing at all.
    setSalePrice(data.asking_price === null ? '' : String(data.asking_price).replace('.', ','))
    setSaleDate(todayIso())
    setSelling(true)
  }

  async function handleSell() {
    if (typedSalePrice === null) return
    try {
      await sell.mutateAsync({ itemId: id, salePrice: typedSalePrice, saleDate })
      setSelling(false)
    } catch {
      // Surfaced below via sell.isError.
    }
  }

  async function handleUnsell() {
    try {
      await unsell.mutateAsync(id)
    } catch {
      // Surfaced below via unsell.isError.
    }
  }

  async function handleSavePhoto() {
    if (!staged) return
    try {
      await replacePhoto.mutateAsync({ itemId: id, image: staged.image })
      setStaged(null)
    } catch {
      // Surfaced below via replacePhoto.isError.
    }
  }

  async function handleDelete() {
    try {
      await removeItem.mutateAsync(id)
      await navigate({ to: '/' })
    } catch {
      // Surfaced below via removeItem.isError.
    }
  }

  return (
    <section className="page">
      <Link to="/" className="backlink">
        <span aria-hidden="true">←</span> Back to inventory
      </Link>

      <article className="detail">
        {displayUrl ? (
          <img
            className="detail__photo detail__photo--image"
            src={displayUrl}
            alt={data.title}
            decoding="async"
          />
        ) : (
          <div className="detail__photo detail__photo--pending" aria-hidden="true" />
        )}

        <div className="detail__info">
          <p className="detail__eyebrow">
            {data.brand ?? data.category ?? 'Uncategorised'}
          </p>
          <h1 className="detail__title">{data.title}</h1>

          <div className="priceblock">
            <div className="priceblock__item">
              <span className="priceblock__label">
                {isSold ? 'Sold for' : 'Asking price'}
              </span>
              <span className="priceblock__value">
                {formatMoney(isSold ? (sale?.sale_price ?? null) : data.asking_price) ?? '—'}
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

          {profit !== null && (
            <p className={profit >= 0 ? 'profit profit--good' : 'profit profit--bad'}>
              Profit: <strong>{formatMoney(profit)}</strong>
            </p>
          )}

          <dl className="fields">
            <Field label="Size" value={data.size} />
            <Field label="Brand" value={data.brand} />
            <Field label="Category" value={data.category} />
            <Field label="Purchase date" value={data.purchase_date} />
            <Field label="Purchase place" value={data.purchase_place} />
            <Field label="Sold on" value={sale?.sale_date ?? null} />
          </dl>

          {data.description && (
            <p className="detail__description">{data.description}</p>
          )}

          {isSold ? (
            <>
              <div className="actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => void handleUnsell()}
                  disabled={unsell.isPending}
                >
                  {unsell.isPending ? 'Moving…' : 'Move back to stock'}
                </button>
                <Link
                  to="/items/$itemId/edit"
                  params={{ itemId: id }}
                  className="button"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className="button button--danger"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={confirmingDelete || removeItem.isPending}
                >
                  Delete
                </button>
              </div>
              <p className="actions__hint">
                Marked sold by mistake? Move it back and the sale is removed.
              </p>
            </>
          ) : (
            <>
              <div className="actions">
                <button
                  type="button"
                  className="button button--primary"
                  onClick={openSellForm}
                  disabled={selling}
                >
                  Mark as sold
                </button>
                <Link
                  to="/items/$itemId/edit"
                  params={{ itemId: id }}
                  className="button"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  className="button button--danger"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={confirmingDelete || removeItem.isPending}
                >
                  Delete
                </button>
              </div>

              {selling && (
                <div className="confirm">
                  <p className="confirm__text">What did it sell for?</p>

                  <div className="form__row">
                    <label className="field">
                      <span className="field__label">Sale price</span>
                      <input
                        className="field__input"
                        type="text"
                        inputMode="decimal"
                        placeholder="0,00"
                        value={salePrice}
                        onChange={(event) => setSalePrice(event.target.value)}
                      />
                    </label>

                    <label className="field">
                      <span className="field__label">Sale date</span>
                      <input
                        className="field__input"
                        type="date"
                        value={saleDate}
                        onChange={(event) => setSaleDate(event.target.value)}
                      />
                    </label>
                  </div>

                  {pendingProfit !== null && (
                    <p
                      className={
                        pendingProfit >= 0 ? 'profit profit--good' : 'profit profit--bad'
                      }
                    >
                      Profit: <strong>{formatMoney(pendingProfit)}</strong>
                    </p>
                  )}

                  {sell.isError && (
                    <p className="notice notice--error" role="alert">
                      Could not record the sale: {sell.error?.message ?? 'unknown error'}
                    </p>
                  )}

                  <div className="confirm__actions">
                    <button
                      type="button"
                      className="button button--primary"
                      onClick={() => void handleSell()}
                      disabled={sell.isPending || typedSalePrice === null}
                    >
                      {sell.isPending ? 'Saving…' : 'Confirm sale'}
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={() => setSelling(false)}
                      disabled={sell.isPending}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {confirmingDelete && (
            <div className="confirm">
              <p className="confirm__text">
                Delete “{data.title}”? Its photo is deleted too. This cannot be
                undone.
              </p>
              <div className="confirm__actions">
                <button
                  type="button"
                  className="button button--danger"
                  onClick={() => void handleDelete()}
                  disabled={removeItem.isPending}
                >
                  {removeItem.isPending ? 'Deleting…' : 'Yes, delete it'}
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={removeItem.isPending}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {removeItem.isError && (
            <p className="notice notice--error" role="alert">
              Could not delete: {removeItem.error?.message ?? 'unknown error'}
            </p>
          )}

          <section className="photo-section">
            <h2 className="photo-section__title">
              {savedPhotoUrl ? 'Change photo' : 'Add a photo'}
            </h2>

            <PhotoPicker
              value={staged}
              onChange={setStaged}
              showPreview={false}
              disabled={replacePhoto.isPending}
              addLabel={savedPhotoUrl ? 'Choose a different photo' : 'Add photo'}
            />

            {staged && (
              <div className="photo-section__actions">
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => void handleSavePhoto()}
                  disabled={replacePhoto.isPending}
                >
                  {replacePhoto.isPending ? 'Saving…' : 'Save photo'}
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => setStaged(null)}
                  disabled={replacePhoto.isPending}
                >
                  Cancel
                </button>
              </div>
            )}

            {replacePhoto.isError && (
              <p className="notice notice--error" role="alert">
                Could not save the photo: {replacePhoto.error?.message ?? 'unknown error'}
              </p>
            )}
          </section>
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
