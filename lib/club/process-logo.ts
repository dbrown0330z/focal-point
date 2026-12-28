import sharp from 'sharp'
import type { LogoKind } from './logo'

const MAX_SIDE = 512
const WORK_SIDE = 1024

export interface ProcessedLogo { png: Buffer; width: number; height: number; kind: LogoKind }

/** Normalises a messy upload: removes an edge-connected white background, trims empty margins,
 *  caps size, and classifies the result for dark-mode display. */
export async function processLogo(input: Buffer): Promise<ProcessedLogo> {
  const { data, info } = await sharp(input, { density: 300 })
    .rotate()
    .resize(WORK_SIDE, WORK_SIDE, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info

  const hadAlpha = (() => { for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true; return false })()

  // Knock out near-white background connected to the image edge (flood fill).
  if (!hadAlpha) {
    const isWhite = (p: number) => data[p] > 238 && data[p + 1] > 238 && data[p + 2] > 238
    const seen = new Uint8Array(w * h)
    const stack: number[] = []
    const push = (x: number, y: number) => {
      const i = y * w + x
      if (seen[i] || !isWhite(i * 4)) return
      seen[i] = 1; stack.push(i)
    }
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1) }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y) }
    while (stack.length) {
      const i = stack.pop()!
      const x = i % w, y = (i / w) | 0
      data[i * 4 + 3] = 0
      if (x > 0) push(x - 1, y)
      if (x < w - 1) push(x + 1, y)
      if (y > 0) push(x, y - 1)
      if (y < h - 1) push(x, y + 1)
    }
  }

  // Bounding box of visible pixels.
  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 16) {
      if (x < minX) minX = x; if (x > maxX) maxX = x
      if (y < minY) minY = y; if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) throw new Error('That image looks empty.')

  let img = sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })

  // Opaque logo with a coloured background: trim the uniform border colour.
  const stillOpaque = (() => {
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return false
    return true
  })()
  if (stillOpaque) {
    const buf = await img.png().toBuffer()
    img = sharp(buf).trim({ threshold: 12 })
  }

  const { data: out, info: oi } = await img
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true })

  // Classify from final pixels.
  const { data: px, info: pi } = await sharp(out).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let transparent = false, lum = 0, n = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 250) transparent = true
    if (px[i + 3] > 128) { lum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; n++ }
  }
  const kind: LogoKind = !transparent ? 'o' : n && lum / n < 110 ? 'd' : 't'
  return { png: out, width: pi.width, height: pi.height, kind }
}
