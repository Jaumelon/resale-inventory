import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { PhotoPicker } from '../../components/PhotoPicker'
import type { StagedPhoto } from '../../components/PhotoPicker'
import { blankDraft, ItemForm } from './ItemForm'
import { useCreateItem } from './queries'
import { newPhotoKey, uploadItemPhoto } from './storage'
import type { ItemDraft } from './types'

/**
 * Add an item, with a photo taken straight from the camera.
 *
 * The fields themselves live in ItemForm, shared with the Edit page.
 */
export function AddItemPage() {
  const navigate = useNavigate()
  const createItem = useCreateItem()

  const [staged, setStaged] = useState<StagedPhoto | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  async function handleSubmit(draft: ItemDraft) {
    setSaveError(null)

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

      <ItemForm
        initial={blankDraft()}
        submitLabel="Save item"
        busyLabel={busy ?? 'Saving…'}
        busy={busy !== null}
        error={saveError ? `Could not save: ${saveError}` : null}
        onSubmit={(draft) => void handleSubmit(draft)}
        leading={
          <div className="field">
            <span className="field__label">Photo</span>
            <PhotoPicker value={staged} onChange={setStaged} disabled={busy !== null} />
          </div>
        }
      />
    </section>
  )
}
