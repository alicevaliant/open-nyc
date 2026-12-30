import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const unit = TILE / 4096
const silver = 0xc4c8cd, edge = 0xe7e7df, gray = 0x8d969c, black = 0x29292f

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Warm translucent ceiling bands meet cool, partly drawn blinds. The backs
// are opaque glass, with shallow relief to keep the rails distinct in profile.
function bay(f, l, r, i, side) {
  const light = side ? i < 7 : i > 1
  const shade = side ? i >= 4 : i === 0 || i === 4 || i === 8
  const base = side && i < 2 ? -0.096 : -0.042
  panel(f, l, r, -1.3, 0.53, base, black)
  panel(f, l, r, 0.53, 3.2, base, light ? 0x656969 : 0x454a4b, 9.375)
  panel(f, l, r, 3.2, 4.21, base, 0x969b97, 9.375)
  panel(f, l, r, 3.54, 3.82, base + 0.02, 0xc0c7c7)
  panel(f, l, r, 4.21, 10, -0.054, light ? 0x9e9e92 : 0x777e7e, 9.375)
  panel(f, l, r, 11.04, 13.71, -0.054, shade ? 0xb4b5ad : 0x999f9f, 9.375)
  panel(f, l, r, 14.74, 17.44, -0.054, shade ? 0xb5b8b8 : 0x95a8b1, 9.375)
  for (const [y, h] of [[10, 11.04], [13.71, 14.74], [17.44, 18.79]]) {
    panel(f, l, r, y, h, -0.013, side ? 0x3e4149 : 0x24262b, 9.375)
    f.box(l, y - 0.034, -0.077, r, y + 0.064, 0.04, gray)
    f.box(l, h - 0.058, -0.077, r, h + 0.04, 0.056, silver)
  }
  // The double-height band has no intervening black spandrel.
  if (light) {
    for (const [top, height] of [[9.96, 1.98], [13.67, 1.02]]) {
      if (top > 10 && shade) continue
      const step = height / (top > 10 ? 4 : 8)
      panel(f, l, r, top - height, top, -0.029, 0xefe3bc, 9.25)
      for (let j = 1; j < height / step; j++) {
        const y = top - step * j
        panel(f, l, r, y, y + 0.032, -0.012, 0xb8b095)
      }
      panel(f, l + 0.35, l + 0.406, top - height, top, 0.007, 0xa59b86)
    }
  }
  for (const y of [11.14, 14.84]) {
    if (y < 12 && !shade) continue
    panel(f, l, r, y + 0.59, y + 0.628, -0.021, gray)
    if (shade) {
      for (let j = 1; j <= 6; j++) {
        const x = l + j * (r - l) / 7
        panel(f, x, x + 0.075, y, y + 2.51, -0.026, 0xaaa9a3, 9.375)
      }
    }
  }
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
    for (let j = 0; j < 4; j++) panel(f, b + 0.44 * j, b + 0.44 * j + 0.029, 0.38, h, 0.013, gray)
  }
  box(side ? a + 2 * span : a, 3.16, -0.11, b, 3.26, 0.079, silver)
  for (let j = 0; j <= count; j++) {
    const x = a + j * span
    const inset = side && j === 1
    const lo = inset ? 4.34 : -0.79
    if (inset) box(x - 0.117, -0.8, -0.13, x + 0.117, lo, -0.049, gray)
    box(x - 0.133, lo, -0.126, x + 0.133, h, 0.124, gray)
    box(x - 0.114, lo, 0.118, x + 0.114, h, 0.176, silver)
    panel(f, x - 0.115, x - 0.083, lo, h, 0.19, edge)
    for (const y of [10.54, 14.23, 18.08]) panel(f, x - 0.113, x + 0.113, y, y + 0.025, 0.188, gray)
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
    panel(g, 0, g.length, -1.3, terrace, 0, 0x998f88)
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
