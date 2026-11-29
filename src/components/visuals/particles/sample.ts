import { logoPaths, type LogoName } from '@/components/brand/paths'

/** World size of a shape's longest side, and the thickness of its rounded body. */
export const SHAPE_SIZE = 2.2
const DEPTH = 0.44
const RES = 480

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Fills a logo with `count` points and gives it a pillowed 3D profile: thin at the
 * edges, full depth inside. Most points sit on the front and back surfaces, so the
 * shape reads as a solid made of beads. Points are ordered left to right, so particle
 * i of one shape and particle i of another sit in roughly the same place, and a
 * morph sweeps across rather than scrambling.
 */
export function sampleShape(name: LogoName, count: number, seed: number): Float32Array {
  const { viewBox, d } = logoPaths[name]
  const [, , vw, vh] = viewBox.split(' ').map(Number) as [number, number, number, number]
  const scale = RES / Math.max(vw, vh)
  const w = Math.ceil(vw * scale) + 2
  const h = Math.ceil(vh * scale) + 2

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.translate(1, 1)
  ctx.scale(scale, scale)
  ctx.fill(new Path2D(d))
  const alpha = ctx.getImageData(0, 0, w, h).data

  // Chamfer distance from each filled pixel to the nearest empty one.
  const dist = new Float32Array(w * h)
  const filled: number[] = []
  for (let i = 0; i < w * h; i++) {
    if (alpha[i * 4 + 3]! > 127) {
      dist[i] = 1e9
      filled.push(i)
    }
  }
  const D = Math.SQRT2
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      if (!dist[i]) continue
      dist[i] = Math.min(dist[i]!, dist[i - 1]! + 1, dist[i - w]! + 1, dist[i - w - 1]! + D, dist[i - w + 1]! + D)
    }
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x
      if (!dist[i]) continue
      dist[i] = Math.min(dist[i]!, dist[i + 1]! + 1, dist[i + w]! + 1, dist[i + w + 1]! + D, dist[i + w - 1]! + D)
    }

  const rand = random(seed)
  const unit = SHAPE_SIZE / RES
  const bevel = RES * 0.075
  const raw = new Float32Array(count * 3)
  const keys = new Float32Array(count)
  for (let k = 0; k < count; k++) {
    const idx = filled[Math.floor(rand() * filled.length)]!
    const px = (idx % w) + rand()
    const py = Math.floor(idx / w) + rand()
    const t = Math.min(dist[idx]! / bevel, 1)
    const half = (DEPTH / 2) * Math.sqrt(1 - (1 - t) * (1 - t))
    const surface = rand() < 0.78
    const z = surface ? (rand() < 0.5 ? -1 : 1) * (0.82 + 0.18 * rand()) * half : (rand() * 2 - 1) * half
    const x = (px - w / 2) * unit
    const y = -(py - h / 2) * unit
    raw[k * 3] = x
    raw[k * 3 + 1] = y
    raw[k * 3 + 2] = z
    keys[k] = x + y * 0.3 + rand() * 0.04
  }

  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => keys[a]! - keys[b]!)
  const out = new Float32Array(count * 3)
  order.forEach((from, to) => {
    out[to * 3] = raw[from * 3]!
    out[to * 3 + 1] = raw[from * 3 + 1]!
    out[to * 3 + 2] = raw[from * 3 + 2]!
  })
  return out
}

/** A loose cloud the sculpture assembles from when the page opens. */
export function scatterCloud(count: number, seed: number): Float32Array {
  const rand = random(seed)
  const out = new Float32Array(count * 3)
  for (let k = 0; k < count; k++) {
    const u = rand() * 2 - 1
    const a = rand() * Math.PI * 2
    const r = 2.6 + rand() * 2.2
    const s = Math.sqrt(1 - u * u)
    // Keep the left-to-right order so the sculpture builds from one side.
    const side = (k / count) * 2 - 1
    out[k * 3] = side * 2.4 + Math.cos(a) * s * r * 0.5
    out[k * 3 + 1] = Math.sin(a) * s * r * 0.6
    out[k * 3 + 2] = u * r * 0.5 + 1.2
  }
  return out
}
