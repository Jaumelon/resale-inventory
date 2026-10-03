import { Link, useNavigate, useParams } from '@tanstack/react-router'

import { draftFromItem } from './api'
import { ItemForm } from './ItemForm'
import { useItem, useUpdateItem } from './queries'
import type { ItemDraft } from './types'

/** Change an item's details. The photo is changed from the item's own page. */
export function EditItemPage() {
  const { itemId } = useParams({ strict: false })
  const id = itemId ?? ''
  const navigate = useNavigate()

  const item = useItem(id)
  const update = useUpdateItem()

  async function handleSave(draft: ItemDraft) {
    try {
      await update.mutateAsync({ id, draft })
      await navigate({ to: '/items/$itemId', params: { itemId: id } })
    } catch {
      // Surfaced by update.isError below.
    }
  }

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

  return (
    <section className="page">
      <Link to="/items/$itemId" params={{ itemId: id }} className="backlink">
        <span aria-hidden="true">←</span> Cancel
      </Link>

      <header className="page__head">
        <h1 className="page__title">Edit item</h1>
        <p className="page__subtitle">{item.data.title}</p>
      </header>

      <ItemForm
        initial={draftFromItem(item.data)}
        submitLabel="Save changes"
        busyLabel="Saving…"
        busy={update.isPending}
        error={
          update.isError
            ? `Could not save: ${update.error?.message ?? 'unknown error'}`
            : null
        }
        onSubmit={(draft) => void handleSave(draft)}
      />
    </section>
  )
}
