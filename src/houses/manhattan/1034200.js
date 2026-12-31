import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const unit = TILE / 4096
const silver = 0xc4c8cd, edge = 0xe7e7df, gray = 0x8d969c, black = 0x29292f

// Curtain coverage in tenths of a clear light, from the left (+) or right (−).
// Each street starts at its first mapped mullion; rows run from low to high.
const fifth = [[10, 0, 0, 0, 10, 0, 4, -2, 3, -3], [10, 10, 7, 0, 7, -2, 10, -2, 7, 0]]
const west43 = [[2, -3, -5, -5, -5, 0, -6, 0, 10, 10, -3, 10], [0, 0, 0, 10, -7, 10, 10, 10, 10, 10, 10, -6]]

function upperLight(f, l, r, i, side, row, y, h) {
  const coverage = (side ? west43 : fifth)[row][i]
  rectReveal(f, l, y, r, h, { from: -0.06, to: -0.34, color: gray, light: [1, 0.76, 0.56, 0.76] })
  const sky = side && i < 2
  panel(f, l, y, r, h, -0.34, row ? (sky ? 0xc1d1d6 : 0x899da2) : 0x777b76, 9.375)
  if (!row && Math.abs(coverage) < 10) {
    const bright = side ? i < 3 || i === 5 : i >= 5
    panel(f, l, y + 0.84, r, h, -0.31, bright ? 0xf1e2b9 : 0xc0b89e, 9.25)
    for (const t of [1.28, 1.72, 2.16]) panel(f, l, y + t, r, y + t + 0.06, -0.285, 0xc2b9a1, 9.25)
  }
  // Fold a short section forward from the back of the light. The rail
  // stays on the glass in front of both the gathered and the open parts.
  const width = (r - l) * Math.abs(coverage) / 10
  const start = coverage < 0 ? r - width : l
  const folds = Math.ceil(width / 0.46)
  for (let j = 0; j < folds; j++) {
    const a = start + j * width / folds, b = start + (j + 1) * width / folds
    const x = (a + b) / 2
    f.face([[a, y, -0.24], [x, y, -0.14], [x, h, -0.14], [a, h, -0.24]], 0xc6c4b9, 9.375)
    f.face([[x, y, -0.14], [b, y, -0.24], [b, h, -0.24], [x, h, -0.14]], 0xadaa9f, 9.375)
  }
  panel(f, l, y + 0.72, r, y + 0.79, -0.044, gray)
}

// In the corner view the luminous ceiling occupies almost half the tall
// pane. Its lower edge rises along 43rd over much darker glass.
function ceiling(f, l, r, i, side) {
  const low = j => side ? 6.45 + 0.35 * Math.max(0, j - 3) : 7.08
  const at = (j, t) => low(j) + (9.96 - low(j)) * t
  const strip = (a, b, z, color) => {
    f.face([[l, at(i, a), z], [r, at(i + 1, a), z], [r, at(i + 1, b), z], [l, at(i, b), z]], color, 9.25)
  }
  strip(0, 1, -0.029, side && i > 5 ? 0xc4bfa8 : 0xeee1bd)
  for (let j = 1; j < 6; j++) strip(j / 6, j / 6 + 0.026, -0.009, 0xc9bea1)
}

function bay(f, l, r, i, side) {
  const light = side ? i < 7 : i > 1
  const base = side && i < 2 ? -0.096 : -0.042
  panel(f, l, -1.3, r, 0.53, base, black)
  panel(f, l, 0.53, r, 3.2, base, light ? 0x656969 : 0x454a4b, 9.375)
  panel(f, l, 3.2, r, 4.21, base, 0x969b97, 9.375)
  panel(f, l, 3.54, r, 3.82, base + 0.02, 0xc0c7c7)
  const tint = side && i >= 4 ? 0x565c5b : light ? 0x948d7e : 0x777e7e
  panel(f, l, 4.21, r, 10, -0.054, tint, 9.375)
  upperLight(f, l + 0.1, r - 0.1, i, side, 0, 11.04, 13.71)
  upperLight(f, l + 0.1, r - 0.1, i, side, 1, 14.74, 17.44)
  for (const [y, h] of [[10, 11.04], [13.71, 14.74], [17.44, 18.79]]) {
    panel(f, l, y, r, h, -0.013, side ? 0x3e4149 : 0x24262b, 9.375)
    f.box(l, y - 0.034, -0.077, r, y + 0.064, 0.04, gray)
    f.box(l, h - 0.058, -0.077, r, h + 0.04, 0.056, silver)
  }
  if (side ? i < 11 : light) ceiling(f, l, r, i, side)
  // Pale upright behind the ninth Fifth Avenue mullion, visible on both sides.
  if (!side && i === 8) {
    panel(f, r - 0.78, 4.21, r, 9.18, 0.016, 0xb9b8aa, 9.375)
    panel(f, r - 0.78, 4.21, r - 0.61, 9.18, 0.032, 0xa29f90, 9.375)
  }
  if (!side && i === 9) panel(f, l, 4.21, l + 0.3, 9.18, 0.016, 0xb9b8aa, 9.375)
}

function curtain(f, side, h) {
  const count = side ? 12 : 10
  const { length: w, box } = f
  const a = 0.165, b = side ? w - 2.07 : w - 0.165
  const span = (b - a) / count
  for (let i = 0; i < count; i++) bay(f, a + i * span, a + (i + 1) * span, i, side)
  // The pre-existing 4 m storefront on West 43rd has its own frame and
  // display. Leave the two bays behind it inset, including the transom.
  if (side) {
    box(a, 3.16, -0.14, a + 2 * span, 3.25, -0.051, gray)
    box(b, -1.3, -0.14, w, h, 0.003, black)
    for (let j = 0; j < 4; j++) panel(f, b + 0.44 * j, 0.38, b + 0.44 * j + 0.029, h, 0.013, gray)
  }
  box(side ? a + 2 * span : a, 3.16, -0.11, b, 3.26, 0.079, silver)
  for (let j = 0; j <= count; j++) {
    const x = a + j * span
    const inset = side && j === 1
    const lo = inset ? 4.34 : -0.79
    if (inset) box(x - 0.117, -0.8, -0.13, x + 0.117, lo, -0.049, gray)
    box(x - 0.133, lo, -0.126, x + 0.133, h, 0.124, gray)
    box(x - 0.114, lo, 0.118, x + 0.114, h, 0.176, silver)
    panel(f, x - 0.115, lo, x - 0.083, h, 0.19, edge)
    for (const y of [10.54, 14.23, 18.08]) panel(f, x - 0.113, y, x + 0.113, y + 0.025, 0.188, gray)
  }
  for (const x of [0, w - 0.17]) box(x, -1.3, -0.22, x + 0.17, h, 0.083, side && x > 0 ? black : silver)
  // Thin folded lip with twice as many brackets as the main wall.
  box(0, h - 0.015, -0.19, w, h + 0.42, 0.144, gray)
  box(0, h + 0.41, -0.21, w, h + 0.487, 0.211, silver)
  for (let i = 0; i < 2 * count; i++) {
    const x = a + i * span * 0.5
    box(x, h, 0.135, x + 0.046, h + 0.44, 0.219, edge)
  }
}

// The 18.79 m terrace and party walls follow the four mapped vertices.
// Inset levels use metres in the Fifth Avenue frame, depth negative.
function mass(batch, ring, f, { terrace, upper, ridge, rear, high }) {
  const at = (i, y) => {
    const [x, z] = ring[i]
    return batch.vertex(x * unit, y - 0.68, z * unit, 0x8d8b86, 1, 5)
  }
  batch.quad(...ring.map((_, i) => at(i, terrace)))
  for (const i of [2, 3]) {
    const g = rowFrame(batch, ring[i], ring[(i + 1) % 4], -0.68)
    panel(g, 0, -1.3, g.length, terrace, 0, 0x998f88)
  }
  const { box } = f
  box(7.81, terrace, -30.64, 23.79, upper - 0.12, -2.86, 0xbcbab5)
  box(13.12, upper, -29.95, 16.3, ridge, -6.71, 0x999894)
  box(0.33, terrace, -37.51, 27.08, rear, -30.49, 0x93918e)
  box(0.47, rear, -36.62, 3.93, high, -32.01, 0x898680)
  box(7.78, upper - 0.12, -30.68, 23.83, upper, -2.81, silver)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(batch, ring, f, fit)
  curtain(f, false, fit.terrace)
  curtain(rowFrame(batch, ring[1], ring[2], -0.68), true, fit.terrace)
}
