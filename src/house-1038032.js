import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Feed the measured slope through the two skew party lines. Only the low
// extension continues to the mapped rear corners.
function envelope({ face, box }, ring) {
  const [[x0, z0], [x1, z1]] = ring
  const span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  const sides = ring.map(([x, z]) => [
    ((x - x0) * u + (z - z0) * v) * TILE / 4096,
    ((x - x0) * v - (z - z0) * u) * TILE / 4096,
  ])
  const deck = (d) => 13.202 - 0.038 * d
  const low = 2.665, split = 15.75
  const point = ([x, d], y) => [x, y, -d]
  const cut = (i, j) => {
    const [x] = sides[i], [end, d] = sides[j]
    return [x + (end - x) * split / d, split]
  }
  const a = cut(0, 3), b = cut(1, 2)
  const roof = 0x716c64, wall = 0xc5c3c1
  for (const [i, j, line, light] of [[0, 3, a, 0.79], [1, 2, b, 0.9]]) {
    face([point(sides[i], -1.32), point(line, -1.32), point(line, deck(split)), point(sides[i], deck(0))], wall, 0, light)
    face([point(line, -1.32), point(sides[j], -1.32), point(sides[j], low), point(line, low)], wall, 0, light)
  }
  face([point(a, low), point(b, low), point(b, deck(split)), point(a, deck(split))], wall, 0, 0.85)
  face([point(sides[2], -1.32), point(sides[3], -1.32), point(sides[3], low), point(sides[2], low)], wall)
  face([point(sides[0], deck(0)), point(sides[1], deck(0)), point(b, deck(split)), point(a, deck(split))], roof)
  face([point(a, low), point(b, low), point(sides[2], low), point(sides[3], low)], roof)
  box(2.22, 12.9, -6.3, 5.04, 14.745, -1.7, 0x847d73)
  box(2.14, 12.8, -9.86, 4.28, 13.515, -6.35, 0x777572)
  box(2.35, 12.68, -11.86, 4.08, 14.715, -9.94, 0x807872)
}

const plaster = 0xe8e8e6, shade = 0xaaaeb5, iron = 0x24272c
function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function field(f, y, h, rows, casements) {
  const { face, box } = f
  const l = 0.27, r = 4.9, dx = (r - l) / 34, dy = (h - y) / rows
  // Pale mortar bed behind a bevel and darker glass in each module.
  panel(f, l, y, r, h, -0.09, 0xbcc4c8)
  for (const x of [l, r]) face([[x, y, 0], [x, h, 0], [x, h, -0.09], [x, y, -0.09]], shade)
  for (const v of [y, h]) face([[l, v, 0], [r, v, 0], [r, v, -0.09], [l, v, -0.09]], shade)
  for (let j = 0; j < rows; j++) {
    const bottom = y + dy * j + 0.009, top = bottom + dy - 0.018
    for (let i = 0; i < 34; i++) {
      if (casements && j >= 7 && j < 17 && (i < 8 || i >= 26)) continue
      const a = l + dx * i + 0.008, b = a + dx - 0.016
      const s = top - 0.025
      panel(f, a, bottom, b, s, -0.063, 0x586373, 9.375)
      face([[a, s, -0.063], [b, s, -0.063], [b, top, -0.085], [a, top, -0.085]], 0xe2e9ed)
      face([[a, bottom, -0.063], [b, bottom, -0.063], [b, bottom - 0.008, -0.087], [a, bottom - 0.008, -0.087]], 0x41444a)
    }
  }
  for (const i of [8, 26]) box(l + i * dx - 0.013, y, -0.082, l + i * dx + 0.013, h, -0.033, 0x83888e)
  if (!casements) return
  for (const a of [l, l + 26 * dx]) {
    const b = a + 8 * dx, sill = y + 7 * dy, head = y + 17 * dy
    panel(f, a, sill, b, head, -0.058, iron)
    for (const x of [a, a + 4 * dx]) panel(f, x + 0.038, sill + 0.05, x + 4 * dx - 0.034, head - 0.04, -0.043, 0x34383c, 9.375)
    box(a, sill - 0.028, -0.076, b, sill + 0.023, 0.018, iron)
    box(a, head - 0.023, -0.076, b, head + 0.028, 0.016, iron)
  }
}

function porch(f) {
  const { face, box, length: w } = f
  // A thin projecting slab turns back into the ribbon-window recess.
  const slab = [[0, 0], [0, 1.32], [1.61, 1.32]]
  for (let i = 1; i <= 8; i++) {
    const a = (Math.PI * i) / 16
    slab.push([1.61 + 0.43 * Math.sin(a), 0.89 + 0.43 * Math.cos(a)])
  }
  slab.push([2.04, 0])
  const at = ([x, z], y) => [x, y, z]
  for (let i = 1; i < slab.length; i++) {
    const a = slab[i - 1], b = slab[i]
    face([at(a, 5.38), at(b, 5.38), at(b, 5.52), at(a, 5.52)], plaster)
    if (i > 1) for (const y of [5.38, 5.52]) face([at(slab[0], y), at(a, y), at(b, y)], y > 5.4 ? plaster : shade)
  }
  box(0.032, -1.32, -1.42, 0.21, 3.01, 0.08, plaster)
  const post = (i, y) => [0.117 + 0.079 * Math.cos(i * Math.PI / 6), y, 0.015 + 0.079 * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 12; i++) face([post(i, 3), post(i + 1, 3), post(i + 1, 5.4), post(i, 5.4)], 0x1e5c84, 0, 0.85 + 0.2 * Math.sin(i * Math.PI / 6))
  box(0.08, -1.32, -1.53, 1.58, 5.39, -1.41, shade)
  panel(f, 0.29, 0, 1.46, 2.79, -1.39, iron)
  panel(f, 0.36, 0.2, 1.38, 2.74, -1.375, 0x53565a)
  for (let i = 0; i < 9; i++) box(0.34 + 0.125 * i, 0, -1.37, 0.364 + 0.125 * i, 2.76, -1.332, iron)
  for (const y of [0.15, 1.25, 2.68]) box(0.35, y, -1.33, 1.36, y + 0.038, -1.303, iron)
  box(1.58, 2.04, -1.43, w, 4.43, 0, plaster)
  box(1.58, -1.32, -1.4, 1.76, 2.04, 0, plaster)
  box(w - 0.19, -1.32, -1.4, w, 5.38, 0, plaster)
  panel(f, 1.76, -1.32, w - 0.19, 2.04, -1.37, 0x525053)
  panel(f, 0.1, 4.42, 1.58, 5.38, -1.38, 0x48505a, 9.375)
  face([[1.58, 4.43, -1.4], [1.58, 4.43, -0.13], [1.58, 5.38, -0.13], [1.58, 5.38, -1.4]], 0x42434a, 9.375)
  panel(f, 1.58, 4.43, w - 0.19, 5.38, -0.13, 0x47454a, 9.375)
  for (let i = 0; i <= 5; i++) {
    const x = 1.58 + i * 0.65
    box(x, 4.43, -0.14, x + 0.045, 5.38, -0.046, iron)
  }
  for (const z of [-0.51, -0.97]) box(1.53, 4.43, z, 1.6, 5.38, z + 0.045, iron)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length: w } = f
  envelope(f, ring)
  porch(f)
  for (const [l, r] of [[0, 0.27], [4.9, w]]) panel(f, l, 5.38, r, 13.62, 0, plaster)
  for (const [y, h] of [[5.38, 6.04], [9.08, 9.41], [12.07, 13.62]]) panel(f, 0.27, y, 4.9, h, 0, plaster)
  box(0, 13.17, -0.22, w, 13.62, -0.035, plaster)
  box(0, 13.61, -0.24, w, 13.655, 0.024, 0xbcc0c3)
  box(0.01, 5.38, -1.44, w, 5.45, -0.003, shade)
  field(f, 6.04, 9.08, 24, true)
  field(f, 9.41, 12.07, 20, false)
}
