/**
 * Generates the app icons.
 *
 * Run with:  node scripts/generate-icons.mjs
 *
 * Why a script instead of a checked-in set of images: the icons are derived
 * from a design that lives in code, so the sizes cannot drift apart or be
 * half-updated. Re-run it after any design change and every size updates
 * together.
 *
 * It depends on nothing but Node itself. The PNG encoder below is deliberately
 * minimal - PNG is a simple format once you strip away the history, and three
 * small chunks (IHDR, IDAT, IEND) are all that is needed.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(projectRoot, 'public')

/** Brand colours, matching the gradient used in the app. */
const GRADIENT_FROM = [99, 102, 241] // #6366f1
const GRADIENT_TO = [168, 85, 247] // #a855f7

/** Samples per pixel, per axis. 4 means 16 samples, which smooths edges well. */
const SUPERSAMPLE = 4

const OUTPUTS = [
  {
    // iOS applies its own rounded mask to this one, so it must be a full opaque
    // square. Pre-rounding it would give a visible double-rounded corner.
    file: 'apple-touch-icon.png',
    size: 180,
    cornerRadius: 0,
    glyphScale: 0.6,
    bleed: true,
  },
  {
    // Used for the home screen on Android and the desktop install prompt, where
    // our own rounded corners look better than a hard square.
    file: 'pwa-192x192.png',
    size: 192,
    cornerRadius: 42,
    glyphScale: 0.52,
    bleed: false,
  },
  {
    file: 'pwa-512x512.png',
    size: 512,
    cornerRadius: 112,
    glyphScale: 0.52,
    bleed: false,
  },
  {
    // Android masks this into whatever shape the launcher uses - circle, squircle,
    // teardrop. Anything outside the middle 80% can be cut off, so the glyph is
    // deliberately much smaller and the background bleeds to the edges.
    file: 'pwa-maskable-512x512.png',
    size: 512,
    cornerRadius: 0,
    glyphScale: 0.4,
    bleed: true,
  },
]

/**
 * Signed distance test for a rounded rectangle centred on the origin.
 * Negative inside, positive outside, so the caller can reason about edges.
 */
function insideRoundedRect(x, y, half, radius) {
  const qx = Math.abs(x) - (half - radius)
  const qy = Math.abs(y) - (half - radius)
  const ax = Math.max(qx, 0)
  const ay = Math.max(qy, 0)
  return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) <= radius
}

/** Renders one icon and returns raw RGBA pixels. */
function renderIcon({ size, cornerRadius, glyphScale, bleed }) {
  const pixels = Buffer.alloc(size * size * 4)
  const centre = size / 2

  const glyphHalf = (size * glyphScale) / 2
  const glyphCorner = glyphHalf * 0.5
  const holeRadius = glyphHalf * 0.21
  const holeX = -glyphHalf * 0.5
  const holeY = -glyphHalf * 0.5

  // The tag is rotated, so each sample is tested in the glyph's own frame.
  const angle = (40 * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  const step = 1 / SUPERSAMPLE
  const sampleCount = SUPERSAMPLE * SUPERSAMPLE

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0
      let green = 0
      let blue = 0
      let alpha = 0

      for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
        for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
          const px = x + (sx + 0.5) * step
          const py = y + (sy + 0.5) * step

          if (
            !bleed &&
            !insideRoundedRect(px - centre, py - centre, centre, cornerRadius)
          ) {
            continue
          }

          // Diagonal gradient, matching the CSS across the app.
          const t = (px + py) / (2 * size)
          let r = GRADIENT_FROM[0] + (GRADIENT_TO[0] - GRADIENT_FROM[0]) * t
          let g = GRADIENT_FROM[1] + (GRADIENT_TO[1] - GRADIENT_FROM[1]) * t
          let b = GRADIENT_FROM[2] + (GRADIENT_TO[2] - GRADIENT_FROM[2]) * t

          const dx = px - centre
          const dy = py - centre
          const localX = dx * cos + dy * sin
          const localY = -dx * sin + dy * cos

          if (insideRoundedRect(localX, localY, glyphHalf, glyphCorner)) {
            const holeDx = localX - holeX
            const holeDy = localY - holeY
            if (Math.sqrt(holeDx * holeDx + holeDy * holeDy) > holeRadius) {
              r = 255
              g = 255
              b = 255
            }
          }

          red += r
          green += g
          blue += b
          alpha += 255
        }
      }

      const index = (y * size + x) * 4

      if (alpha === 0) continue

      // Average colour over the covered samples only, so partially covered edge
      // pixels do not fade towards black.
      const covered = alpha / 255
      pixels[index] = Math.round(red / covered)
      pixels[index + 1] = Math.round(green / covered)
      pixels[index + 2] = Math.round(blue / covered)
      pixels[index + 3] = Math.round(alpha / sampleCount)
    }
  }

  return pixels
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)

  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])

  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))

  return Buffer.concat([length, body, crc])
}

function encodePng(width, height, rgba) {
  // Each scanline is prefixed with a filter byte. Zero means "no filter", which
  // compresses slightly worse but keeps this encoder to a dozen lines.
  const stride = width * 4
  const raw = Buffer.alloc(height * (stride + 1))

  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // colour type: RGBA
  header[10] = 0 // compression
  header[11] = 0 // filter
  header[12] = 0 // interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(publicDir, { recursive: true })

for (const output of OUTPUTS) {
  const pixels = renderIcon(output)
  const png = encodePng(output.size, output.size, pixels)
  writeFileSync(join(publicDir, output.file), png)
  console.log(`wrote public/${output.file}  (${output.size}x${output.size}, ${png.length} bytes)`)
}
