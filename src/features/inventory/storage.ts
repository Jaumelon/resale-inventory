import type { ProcessedImage } from '../../lib/image'
import { supabase } from '../../lib/supabase'

export const ITEM_IMAGE_BUCKET = 'item-images'

/**
 * How long a viewing link stays valid.
 *
 * A week is long enough to be invisible in normal use - the app silently
 * refreshes links when it loads - while a link that leaks in a screenshot or
 * browser history stops working soon after.
 */
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7

export type UploadedPhoto = {
  fullPath: string
  thumbPath: string
}

function extensionFor(contentType: string): string {
  return contentType === 'image/webp' ? 'webp' : 'jpg'
}

/** A fresh folder name for a new item's photos. */
export function newPhotoKey(): string {
  return crypto.randomUUID()
}

/**
 * Uploads the full-size image and its thumbnail.
 *
 * Paths look like `items/<uuid>/full.webp`. The uuid is random so paths cannot
 * be guessed, and the bucket is private on top of that.
 */
export async function uploadItemPhoto(
  key: string,
  image: ProcessedImage,
): Promise<UploadedPhoto> {
  const fullPath = `items/${key}/full.${extensionFor(image.full.type)}`
  const thumbPath = `items/${key}/thumb.${extensionFor(image.thumbnail.type)}`

  const { error: fullError } = await supabase.storage
    .from(ITEM_IMAGE_BUCKET)
    .upload(fullPath, image.full, {
      contentType: image.full.type,
      // Content never changes for a given path, so it is safe to cache hard.
      cacheControl: '31536000',
    })

  if (fullError) throw fullError

  const { error: thumbError } = await supabase.storage
    .from(ITEM_IMAGE_BUCKET)
    .upload(thumbPath, image.thumbnail, {
      contentType: image.thumbnail.type,
      cacheControl: '31536000',
    })

  if (thumbError) throw thumbError

  return { fullPath, thumbPath }
}

/**
 * Turns stored paths into temporary viewing links, in one request.
 *
 * The plural form matters: signing 200 photos one at a time would be 200 round
 * trips. `createSignedUrls` does them together.
 */
export async function signedImageUrls(paths: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  if (paths.length === 0) return result

  const { data, error } = await supabase.storage
    .from(ITEM_IMAGE_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)

  if (error) throw error

  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) result.set(entry.path, entry.signedUrl)
  }

  return result
}
