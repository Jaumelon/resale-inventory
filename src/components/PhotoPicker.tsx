import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'

import { processImage } from '../lib/image'
import type { ProcessedImage } from '../lib/image'

export type StagedPhoto = {
  image: ProcessedImage
  previewUrl: string
}

type PhotoPickerProps = {
  value: StagedPhoto | null
  onChange: (photo: StagedPhoto | null) => void
  disabled?: boolean
  addLabel?: string
  replaceLabel?: string
  /**
   * Hide the built-in preview. Used where the page already displays the photo
   * in a large format, so showing it twice would be noise.
   */
  showPreview?: boolean
}

/**
 * Take or choose a photo, compress it in the browser, and hand back the result.
 *
 * The file is processed the moment it is selected, so the preview shows exactly
 * what will be uploaded rather than the original 8 MB file, and the user finds
 * out immediately if something is wrong with it.
 */
export function PhotoPicker({
  value,
  onChange,
  disabled = false,
  addLabel = 'Add photo',
  replaceLabel = 'Replace photo',
  showPreview = true,
}: PhotoPickerProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Release the preview blob once it is replaced or the component goes away,
  // otherwise the memory is held for the lifetime of the tab.
  useEffect(() => {
    return () => {
      if (value) URL.revokeObjectURL(value.previewUrl)
    }
  }, [value])

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Clearing the input means choosing the same file twice still fires.
    event.target.value = ''
    if (!file) return

    setError(null)
    setBusy(true)

    try {
      const image = await processImage(file)
      onChange({ image, previewUrl: URL.createObjectURL(image.full) })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That photo could not be processed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="photo-field">
      {showPreview &&
        (value ? (
          <div className="photo-field__preview">
            <img src={value.previewUrl} alt="The photo you selected" />
          </div>
        ) : (
          <div className="photo-field__empty">No photo yet</div>
        ))}

      <div className="photo-field__actions">
        <label className="button">
          {value ? replaceLabel : addLabel}
          <input
            className="photo-field__input"
            type="file"
            accept="image/*"
            onChange={handleChange}
            disabled={disabled || busy}
          />
        </label>

        {value && (
          <button
            type="button"
            className="button"
            onClick={() => onChange(null)}
            disabled={disabled || busy}
          >
            Remove
          </button>
        )}
      </div>

      {busy && <p className="photo-field__busy">Compressing photo…</p>}

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
