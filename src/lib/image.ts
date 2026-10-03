/**
 * Turning a phone photo into something small enough to store for free.
 *
 * An iPhone photo is typically 3-12 MB. Left alone, 200 items would fill the
 * free tier. Resized and re-encoded here, the same photo lands around 150 KB -
 * so thousands of items fit comfortably.
 *
 * Everything happens in the browser: the original never leaves the device.
 */

/** Longest edge of the image shown on the detail page. */
const FULL_MAX_EDGE = 1000
/** Longest edge used for grid cards. Small enough to scroll thousands quickly. */
const THUMBNAIL_MAX_EDGE = 300

const FULL_QUALITY = 0.72
const THUMBNAIL_QUALITY = 0.7

export type ProcessedImage = {
  full: Blob
  thumbnail: Blob
  width: number
  height: number
}

export async function processImage(file: File): Promise<ProcessedImage> {
  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await loadImageElement(objectUrl)
    const full = await drawToBlob(image, FULL_MAX_EDGE, FULL_QUALITY)
    const thumbnail = await drawToBlob(image, THUMBNAIL_MAX_EDGE, THUMBNAIL_QUALITY)

    return {
      full: full.blob,
      thumbnail: thumbnail.blob,
      width: full.width,
      height: full.height,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('That file could not be read as an image.'))
    image.src = url
  })
}

async function drawToBlob(
  image: HTMLImageElement,
  maxEdge: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const sourceWidth = image.naturalWidth
  const sourceHeight = image.naturalHeight

  if (sourceWidth === 0 || sourceHeight === 0) {
    throw new Error('That image appears to be empty.')
  }

  // Never enlarge: a small photo stays its original size.
  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot process images.')

  // Drawing an <img> applies any EXIF orientation tag automatically in modern
  // browsers, so portrait photos taken on a phone come out the right way up
  // rather than rotated 90 degrees.
  context.drawImage(image, 0, 0, width, height)

  const blob = await encode(canvas, quality)
  return { blob, width, height }
}

/**
 * Prefer WebP, fall back to JPEG.
 *
 * Older Safari can return a silent `null` or a PNG for a WebP request, so the
 * result is checked rather than trusted.
 */
async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const webp = await toBlob(canvas, 'image/webp', quality)
  if (webp && webp.type === 'image/webp') return webp

  const jpeg = await toBlob(canvas, 'image/jpeg', quality)
  if (jpeg) return jpeg

  throw new Error('This browser could not compress the image.')
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}
