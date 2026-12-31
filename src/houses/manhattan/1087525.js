import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const sand = 0xcfbba4, sill = 0xb39d87, bronze = 0x504036, metal = 0x918271
const panel = 0xa1a5a9, roof = 0x7b7c7e, shade = 0x716054
const rows = [6.4, 9.23, 12.05, 14.85, 17.68, 20.46, 23.31, 26.15, 29.02]

function massing({ face, box, length: w }, ring) {
  const [a, b, , c] = ring
  const s = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * s, v = (b[1] - a[1]) * s
  const shift = (c[0] - a[0]) * u + (c[1] - a[1]) * v
  const depth = (c[0] - a[0]) * v - (c[1] - a[1]) * u
  const p = (x, y, d) => [x + (shift * d) / depth, y, -d]
  const side = (x, a, b, y, h, tint) =>
    face([p(x, y, a), p(x, y, b), p(x, h, b), p(x, h, a)], tint, 0, 0.86)
  const cross = (d, l, r, y, h, tint) =>
    face([p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d)], tint)
  const deck = (l, r, a, b, y) =>
    face([p(l, y, a), p(r, y, a), p(r, y, b), p(l, y, b)], roof, 5)

  // Three terraces facing the street, two more on the back.
  const front = 4.18, rear = 17.62, high = 38.38
  for (const [l, r, y] of [[0, 8, 35.45], [8, 10, 32.6], [10, w, 29.64]]) {
    deck(l, r, 0, front, y)
    cross(front, l, r, y, high, sand)
  }
  side(8, 0, front, 32.6, 35.45, panel)
  side(10, 0, front, 29.64, 32.6, panel)
  side(0, 0, front, -0.7, 35.45, panel)
  side(w, 0, front, -0.7, 29.64, panel)
  for (const x of [0, w]) side(x, front, rear, -0.7, high, panel)
  deck(0, w, front, rear, high)
  for (const [l, r, y] of [[0, 11.48, 29.52], [11.48, w, 26.5]]) {
    deck(l, r, rear, depth, y)
    cross(rear, l, r, y, high, panel)
    cross(depth, l, r, -0.7, y, panel)
  }
  side(11.48, rear, depth, 26.5, 29.52, panel)
  side(0, rear, depth, -0.7, 29.52, panel)
  side(w, rear, depth, -0.7, 26.5, panel)

  // The taller rearward front plane peeks above the open beam at right.
  box(0, high, -4.52, w - 0.03, 39.36, -front, sand)
  box(0.03, high, -17.59, w - 0.15, 39.32, -17.28, panel)
  box(0, high, -12.94, 5.73, 46.96, -8.25, panel)
  box(5.73, high, -10.42, 7.43, 45.13, -8.25, panel)
  box(5.73, high, -12.22, 14.05, 41.08, -9.48, 0x909398)
  for (const x of [13.27, 15.38]) {
    box(x, 33.4, -front, x + 1.76, 35.32, -4.13, bronze)
    box(x, 36.08, -front, x + 1.76, 38, -4.13, bronze)
  }
  // Light joints in the otherwise blank exposed side panels.
  for (const y of [20.55, 23.39, 26.22, 29.04, 31.89, 34.74, 37.59]) {
    side(w + 0.018, y > 29.64 ? front : 0, rear, y, y + 0.038, roof)
  }
  for (let d = 2; d < rear; d += 2) {
    side(w + 0.022, d, d + 0.037, 19.8, d < front ? 29.64 : high, roof)
  }
}

const rect = (l, r, y, h) => [[l, y], [r, y], [r, h], [l, h]]

function facade(frame) {
  const { face, box, length: w } = frame
  const outline = [[0, -0.7], [w, -0.7], [w, 29.64], [10, 29.64], [10, 32.6],
    [8, 32.6], [8, 35.45], [0, 35.45]]
  const offsets = []
  const plate = (l, r, y, h, z, color, kind) => face(rect(l, r, y, h).map((p) => [...p, z]), color, kind)
  function opening(l, r, y, h, z) {
    const shape = rect(l, r, y, h)
    offsets.push(outline.length)
    outline.push(...shape)
    let a = shape.at(-1)
    for (const b of shape) {
      face([[...a, 0], [...b, 0], [...b, z], [...a, z]], shade)
      a = b
    }
    plate(l, r, y, h, z, bronze)
  }
  function window(l, r, h, type = 'triplet') {
    const wide = type === 'triplet'
    const y = h - (wide ? 2.29 : 2.14), z = -0.21
    opening(l, r, y, h, z)
    const low = y + (wide ? 0.56 : type === 'banded' ? 0.44 : 0)
    if (wide) {
      // The two stiles run past the low rail, framing a grille between short lights.
      const inset = (r - l) * 0.24
      const left = l + inset, right = r - inset
      sashFrame(frame, left - 0.05, y + 0.02, right + 0.05, h - 0.03, {
        stiles: [0.1, -0.22, -0.11, bronze],
      })
      for (const [a, b] of [[l, left], [right, r]]) {
        plate(a + 0.042, b - 0.042, y + 0.04, h - 0.07, z + 0.016, 0x516473, 9.375)
      }
      const a = left + 0.042, b = right - 0.042
      plate(a, b, low + 0.04, h - 0.07, z + 0.016, 0x667984, 9.375)
      for (let k = 1; k < 6; k++) {
        const line = y + 0.083 * k
        plate(a, b, line, line + 0.023, z + 0.04, 0x302c29)
      }
    } else {
      plate(l + 0.042, r - 0.042, low + 0.04, h - 0.07, z + 0.016, 0x516473, 9.375)
      if (type === 'banded') box(l + 0.04, y + 0.04, z - 0.01, r - 0.04, low, -0.16, 0x392f2a)
    }
    if (low > y) box(l + 0.02, low - 0.05, z - 0.02, r - 0.02, low + 0.05, -0.08, 0x70594a)
    box(l - 0.024, y - 0.045, -0.08, r + 0.024, y, 0.057, metal)
  }
  for (const h of rows) {
    window(0.96, 5.04, h)
    window(6.94, 11.1, h)
    window(12.43, 16.56, h)
    plate(0, w, h + 0.15, h + 0.18, 0.014, sill)
    for (const x of [0.49, 5.98, 11.79, 17.11]) plate(x, x + 0.032, h - 2.62, h + 0.15, 0.014, sill)
  }
  window(1.4, 5.18, 31.64)
  window(7.24, 9.28, 31.64, 'banded')
  window(1.55, 3.4, 34.35, 'banded')
  window(4.33, 6, 34.35, 'plain')
  window(6.47, 7.3, 34.35, 'plain')

  // Recessed vestibule, glazed sectional doors and cylindrical pier.
  opening(0.92, 4.72, 0.03, 3.22, -0.48)
  for (const [l, r] of [[1.02, 1.73], [1.81, 3.1], [3.18, 4.6]]) {
    plate(l, r, 0.22, 2.44, -0.44, 0x364149, 9.375)
    plate(l, r, 2.55, 3.13, -0.44, 0x43515a, 9.375)
    box(l - 0.075, 0.04, -0.47, l, 2.55, -0.35, metal)
  }
  for (const x of [2.92, 3.3]) box(x, 0.8, -0.46, x + 0.045, 1.46, -0.28, sand)
  box(0.92, 2.44, -0.47, 4.72, 2.55, -0.35, metal)
  opening(6.6, 16.62, 0.03, 3.22, -0.53)
  for (const l of [6.6, 11.61]) {
    for (let i = 0; i < 3; i++) {
      const x = l + i * 1.67
      for (let j = 0; j < 5; j++) {
        const y = 0.11 + j * 0.62
        plate(x + 0.05, x + 1.62, y, y + 0.55, -0.51, j === 0 ? metal : 0x75868b, j ? 9.375 : 0)
      }
    }
    for (let j = 1; j < 5; j++) {
      const y = 0.04 + j * 0.62
      box(l, y, -0.52, l + 5.01, y + 0.07, -0.39, metal)
    }
  }
  const pier = (i, y) => [11.61 + 0.29 * Math.cos(i * Math.PI / 8), y, -0.2 + 0.29 * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    face([pier(i, 0), pier(i + 1, 0), pier(i + 1, 3.22), pier(i, 3.22)], sand, 0,
      0.87 + 0.12 * Math.sin(i * Math.PI / 8))
  }
  const tri = earcut(outline.flat(), offsets)
  for (let i = 0; i < tri.length; i += 3) face(tri.slice(i, i + 3).map((n) => [...outline[n], 0]), sand)

  box(0, 35.45, -0.29, 8, 35.95, 0, sand)
  box(-0.02, 35.95, -0.33, 8.02, 36.03, 0.16, metal)
  box(6.1, 31.18, 0, 6.32, 35.95, 0.21, sill)
  box(10, 29.64, -0.27, w, 30.15, 0, sand)
  box(10, 30.15, -0.3, w, 30.24, 0.12, metal)
  box(8, 32.6, -0.27, w, 33.19, 0.04, sill)
  box(w - 0.76, 30.24, -0.34, w, 32.6, 0, sand)
  box(11.63, 28.96, -0.16, 11.91, 32.61, 0.2, sill)
  box(w - 0.24, 32.6, -4.18, w - 0.03, 33.19, -0.27, metal)
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  massing(frame, ring)
  facade(frame)
}
