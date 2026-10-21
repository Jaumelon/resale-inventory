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

/**
 * Photos above this size get decoded straight down to a smaller width.
 *
 * Decoding a 12-48 megapixel camera photo at full resolution briefly needs
 * 50-200 MB of RAM. iOS Safari enforces a strict memory ceiling per tab, so on
 * a phone the same photo succeeds or fails depending on how much memory happens
 * to be free at that moment — which is why the bug appeared and then vanished.
 * Asking the browser to decode at a reduced size avoids the spike entirely.
 *
 * Small files are left alone: they are cheap either way, and shrinking them
 * first would only blur them. Because every image is eventually scaled to its
 * longest edge, resizing early costs nothing in the final output.
 */
const LARGE_FILE_BYTES = 1_000_000
const PRE_DECODE_WIDTH = 1600

export async function processImage(file: File): Promise<ProcessedImage> {
  const source = await decodeImage(file)

  try {
    const full = await renderToBlob(source, FULL_MAX_EDGE, FULL_QUALITY)
    const thumbnail = await renderToBlob(source, THUMBNAIL_MAX_EDGE, THUMBNAIL_QUALITY)

    return {
      full: full.blob,
      thumbnail: thumbnail.blob,
      width: full.width,
      height: full.height,
    }
  } finally {
    source.release()
  }
}

/** A decoded image, however it was decoded, with a way to free it again. */
type DecodedImage = {
  width: number
  height: number
  drawTo(context: CanvasRenderingContext2D, width: number, height: number): void
  release(): void
}

/**
 * Decodes with `createImageBitmap` where possible.
 *
 * That runs on a worker thread rather than the main thread, and for large files
 * it resizes *while* decoding, so the full-size pixels never exist in memory at
 * all. The `<img>` path remains as a fallback for formats or older browsers
 * that refuse it.
 */
async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    const options: ImageBitmapOptions = { imageOrientation: 'from-image' }

    if (file.size >= LARGE_FILE_BYTES) {
      options.resizeWidth = PRE_DECODE_WIDTH
      options.resizeQuality = 'high'
    }

    try {
      const bitmap = await createImageBitmap(file, options)

      return {
        width: bitmap.width,
        height: bitmap.height,
        drawTo: (context, width, height) => {
          context.drawImage(bitmap, 0, 0, width, height)
        },
        release: () => {
          bitmap.close()
        },
      }
    } catch {
      // Fall through: some browsers refuse particular formats here.
    }
  }

  return decodeWithImgElement(file)
}

async function decodeWithImgElement(file: File): Promise<DecodedImage> {
  const objectUrl = URL.createObjectURL(file)
  let loaded = false

  try {
    const image = await loadImageElement(objectUrl)

    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      throw new Error('That image appears to be empty.')
    }

    loaded = true

    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      drawTo: (context, width, height) => {
        // Drawing an <img> applies any EXIF orientation tag automatically, so
        // portrait photos come out the right way up rather than rotated.
        context.drawImage(image, 0, 0, width, height)
      },
      release: () => {
        URL.revokeObjectURL(objectUrl)
      },
    }
  } finally {
    if (!loaded) URL.revokeObjectURL(objectUrl)
  }
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => {
      reject(
        new Error(
          'That file could not be read as an image. If it is a large photo, close a few apps and try again.',
        ),
      )
    }
    image.src = url
  })
}

async function renderToBlob(
  source: DecodedImage,
  maxEdge: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  // Never enlarge: a small photo keeps its original size.
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot process images.')

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'

  source.drawTo(context, width, height)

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
