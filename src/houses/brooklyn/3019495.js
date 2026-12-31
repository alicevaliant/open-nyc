import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'

const brick = 0xa65849, terra = 0xc67660, bed = 0x793f37, stone = 0x80594e
const trim = 0x64433c, sash = 0x432b25, slate = 0x636b74, metal = 0x353339

function light(f, x, w, y, h, z = 0, arch = false) {
  const l = x - w / 2, r = l + w
  const rise = arch ? 0.102 : 0
  for (const a of [l - 0.15, r]) f.box(a, y, z - 0.03, a + 0.15, h, z + 0.17, stone)
  panel(f, l, y, r, h, z + 0.05, sash)
  panel(f, l + 0.06, y + 0.08, r - 0.06, h - 0.08, z + 0.061, 0x6a7b80, 9.375)
  const mid = (h + y) / 2
  panel(f, l, mid - 0.034, r, mid + 0.034, z + 0.093, sash)
  if (!arch) {
    f.box(l - 0.18, y - 0.14, z - 0.03, r + 0.18, y, z + 0.218, trim)
    f.box(l - 0.15, h, z - 0.03, r + 0.15, h + 0.17, z + 0.187, stone)
    return
  }
  const p = (t, u, d) => [x + t * (w / 2 + u), h + rise * (1 - t * t) + u, z + d]
  for (let i = -4; i < 4; i++) {
    const a = i / 4, b = a + 0.25
    f.face([p(a, 0, 0.172), p(b, 0, 0.172), p(b, 0.15, 0.172), p(a, 0.15, 0.172)], stone)
    f.face([p(a, 0, 0.049), p(b, 0, 0.049), p(b, 0, 0.172), p(a, 0, 0.172)], sash)
    f.face([[x, h, z + 0.05], p(a, 0, 0.05), p(b, 0, 0.05)], sash)
  }
}

// A pair shares one sill and one relief field; the Lincoln bay hides the field.
function upperLights(f, centers, w, y, h, z = 0, relief = true) {
  for (const x of centers) light(f, x, w, y, h, z, true)
  const l = centers[0] - w / 2, r = centers.at(-1) + w / 2
  f.box(l - 0.18, y - 0.14, z - 0.03, r + 0.18, y, z + 0.218, trim)
  if (!relief) return
  for (const x of [l - 0.15, r]) f.box(x, 8.88, z, x + 0.15, y - 0.14, z + 0.17, stone)
  const mid = (8.88 + y - 0.14) / 2
  panel(f, l, 8.88, r, y - 0.14, z + 0.026, bed)
  const n = Math.round((r - l) / 0.25), pitch = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + pitch * (i + 0.5)
    for (const sign of [-1, 1]) {
      traceryBar(f, [x, mid - 0.067], [x + sign * pitch / 2, mid + 0.067], 0.042, z + 0.069, terra,
        { back: z + 0.026, shade: bed })
    }
  }
}

// Shift the right edge to match the visible sliver of glass under the shelf.
// Estimate the hidden left jamb from the width of the sash above.
function cornerBase(f) {
  const l = 1.05, r = 2.08, bottom = 1.92, head = 4.69
  panel(f, 0, 1.54, f.length, bottom, 0, brick, 0.25)
  panel(f, 0, bottom, l, head, 0, brick, 0.25)
  panel(f, r, bottom, f.length, head, 0, brick, 0.25)
  panel(f, 0, head, f.length, 12.74, 0, brick, 0.25)
  rectReveal(f, l, bottom, r, head, { from: -0.01, to: -0.1, color: trim, light: [1, 0.78, 0.55, 0.83] })
  panel(f, l, bottom, r, head, -0.1, 0x586970, 9.375)
  sashFrame(f, l, bottom, r, head, {
    stiles: [0.065, -0.085, sash], rails: [0.07, -0.065, sash], at: [bottom, 3.29, head - 0.07],
  })
  for (const x of [l - 0.16, r]) f.box(x, bottom, -0.01, x + 0.16, head, 0.12, stone)
  f.box(l - 0.19, bottom - 0.14, -0.01, r + 0.19, bottom, 0.18, trim)
  f.box(0, head, -0.01, f.length, 5, 0.16, stone)
  for (const x of [0.16, l - 0.08, r + 0.08, f.length - 0.16]) {
    f.box(x - 0.08, 5, -0.01, x + 0.08, 5.44, 0.17, stone)
    f.box(x - 0.12, 5.44, -0.01, x + 0.12, 5.58, 0.31, trim)
  }
}

function band(f, left, right, out = 0) {
  const { box } = f
  for (const [a, b, t, color] of [[5.48, 5.6, 0.09, trim], [8.75, 8.88, 0.11, stone],
    [11.73, 11.85, 0.18, trim], [12.37, 12.53, 0.2, stone], [12.53, 12.63, 0.27, trim],
    [12.63, 12.74, 0.31, slate]]) box(left - t * 0.38, a, -0.03, right + t * 0.38, b, out + t, color)
  const count = Math.round((right - left) / 0.56)
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * (right - left) / count
    box(x - 0.094, 11.53, out - 0.02, x + 0.094, 11.73, out + 0.15, i % 2 ? brick : bed)
    panel(f, x - 0.123, 11.96, x + 0.123, 12.23, out + 0.037, bed)
    panel(f, x - 0.083, 12, x + 0.083, 12.18, out + 0.049, terra)
  }
}

function gable(f, x, width) {
  const { face, box } = f
  const peak = [x, 14.96, 0.08]
  const l = x - width / 2, r = x + width / 2
  face([[l, 12.67, 0.08], [r, 12.67, 0.08], peak], brick, 0.25)
  for (const a of [l, r]) {
    face([[a, 12.67, 0.08], peak, [x, 14.96, -2.18], [a, 12.67, -2.18]], slate)
    face([[a, 12.67, 0.22], [x, 14.96, 0.22], [x, 15.19, 0.22], [a, 12.9, 0.22]], stone)
    box(a - 0.125, 12.64, -0.08, a + 0.125, 12.94, 0.26, trim)
  }
  box(x - 0.082, 14.98, -0.08, x + 0.082, 15.36, 0.21, trim)
  light(f, x, 0.68, 12.78, 13.74, 0.087)
  panel(f, x - 0.024, 12.78, x + 0.024, 13.74, 0.19, sash)
}

function dormer(f, x) {
  f.box(x - 0.53, 12.71, -1.92, x + 0.53, 13.8, -0.26, slate)
  light(f, x, 0.74, 12.8, 13.57, -0.24)
  f.box(x - 0.63, 13.74, -1.92, x + 0.63, 13.87, 0.05, metal)
  const apex = [x, 14.34, -0.75]
  const p = [[x - 0.67, 13.87, 0.08], [x + 0.67, 13.87, 0.08],
    [x + 0.67, 13.87, -1.64], [x - 0.67, 13.87, -1.64]]
  p.forEach((a, i) => f.face([a, p[(i + 1) % 4], apex], slate, 0, 1 - i * 0.08))
}

function entrance(f) {
  const { box } = f
  box(5.76, -0.27, 0.01, 8.36, 1.46, 1.44, stone)
  for (let i = 0; i < 8; i++) {
    box(5.94, -0.35, 1.43 + i * 0.29, 8.18, 1.46 - (i + 1) * 1.46 / 9, 1.72 + i * 0.29, trim)
  }
  for (const x of [5.9, 8.22]) {
    for (let i = 0; i <= 8; i++) {
      const z = 1.42 + i * 0.29, y = 1.46 - i * 1.46 / 9
      box(x - 0.034, y - 0.23, z - 0.036, x + 0.034, y + 0.92, z + 0.036, metal)
    }
    f.face([[x, 2.38, 1.4], [x, 1.07, 3.78], [x, 1.15, 3.78], [x, 2.46, 1.4]], metal)
    box(x - 0.23, 1.46, 0, x + 0.23, 5.22, 0.51, stone)
    for (const y of [1.46, 4.87, 5.1]) box(x - 0.32, y, -0.02, x + 0.32, y + 0.17, 0.68, trim)
  }
  panel(f, 6.1, 1.46, 8.02, 5.2, 0.23, 0x251f20)
  for (const x of [6.6, 7.52]) {
    panel(f, x - 0.41, 1.51, x + 0.41, 4.28, 0.253, sash)
    for (const [y, h] of [[2.12, 4.16], [4.44, 4.96]]) panel(f, x - 0.323, y, x + 0.323, h, 0.27, 0x415256, 9.375)
  }
  box(5.42, 5.21, -0.05, 8.73, 5.59, 0.83, trim)
  for (let i = 0; i < 10; i++) box(5.52 + i * 0.33, 5.52, 0.33, 5.65 + i * 0.33, 5.75, 0.89, stone)
  box(5.36, 5.72, -0.06, 8.76, 5.83, 0.98, stone)
}

// The steep skirt ends about two metres inside the street walls. Above it
// the shallow roof rises toward the party wall, except by the front edge.
function roof({ face, length }, corners) {
  const x = [-0.82, 4.4, length], d = [2, 5.8, 12.25, 13.35]
  const top = [
    [15.22, 15.22, 15.22],
    [15.22, 15.58, 16.45],
    [15.22, 15.58, 16.45],
    [15.22, 15.28, 16.16],
  ].map((row, i) => row.map((h, j) => [x[j], h, -d[i]]))
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      face([top[i][j], top[i][j + 1], top[i + 1][j + 1], top[i + 1][j]], slate)
    }
  }
  const [a, b, c, e, f, g, h, k] = corners.map(([u, z]) => [u, 12.74, z])
  face([a, b, top[0][2], top[0][0]], slate, 0, 0.88)
  face([b, c, top[3][2], top[2][2]], slate, 0, 0.78)
  for (let i = 0; i < 2; i++) face([b, top[i + 1][2], top[i][2]], slate, 0, 0.78)
  face([c, e, top[3][1], top[3][2]], slate, 0, 0.82)
  face([e, f, g, top[3][1]], slate, 0, 0.81)
  face([g, h, top[3][0], top[3][1]], slate, 0, 0.78)
  face([h, k, top[0][0], top[3][0]], slate, 0, 0.92)
  face([k, a, top[0][0]], slate)
}

export function draw(batch, spec) {
  const ring = spec.ring
  const edge = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = edge(0), side = edge(6), corner = edge(7)
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const k = f.length / (u * u + v * v)
  for (let i = 0; i < ring.length; i++) {
    const wall = edge(i)
    panel(wall, 0, -0.98, wall.length, 1.54, 0, stone)
    if (i === 7) cornerBase(wall)
    else panel(wall, 0, 1.54, wall.length, 12.74, 0, brick, 0.25)
  }
  roof(f, ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * k,
    ((z - a[1]) * u - (x - a[0]) * v) * k]))

  // Seventh Avenue has an asymmetrical cap: small dormer, then gabled entry bay.
  band(f, 0, 5.21)
  f.box(5.21, 1.47, -0.06, f.length, 12.68, 0.187, brick, 0.25)
  band(f, 5.21, f.length, 0.187)
  for (const [y, h] of [[1.92, 4.6], [5.88, 8.07]]) light(f, 2.68, 1.02, y, h)
  upperLights(f, [2.73], 0.99, 9.26, 11.05)
  light(f, 6.86, 0.99, 5.97, 8.29, 0.19)
  upperLights(f, [6.36, 7.49], 0.79, 9.42, 11.17, 0.19)
  entrance(f)
  dormer(f, 2.72)
  gable(f, 7.23, 3.3)

  // A separate single light on the chamfer above the iron cresting.
  band(corner, 0, corner.length)
  upperLights(corner, [1.72], 0.99, 9.41, 11.18)
  light(corner, 1.72, 1.03, 6, 8.22)
  corner.box(0, 5.58, -0.04, corner.length, 5.84, 0.37, trim)
  corner.box(0, 5.89, 0.21, corner.length, 5.97, 0.29, metal)
  for (let i = 0; i <= 22; i++) {
    const x = i * 0.154
    corner.box(x, 5.81, 0.224, x + 0.035, 6.14 + (i % 2) * 0.16, 0.28, metal)
  }

  // Lincoln Place: projecting two-storey bay, pair above it and taller chimney beyond.
  band(side, 0, side.length)
  upperLights(side, [2.2], 1.04, 9.34, 11.15, 0, false)
  upperLights(side, [6.01, 7.19], 0.86, 9.34, 11.15, 0, false)
  side.box(4.87, -0.77, -0.01, 8.24, 1.58, 0.51, stone)
  side.box(4.87, 1.58, -0.01, 8.24, 9.19, 0.51, brick, 0.25)
  for (const y of [5.58, 8.82, 9.03]) side.box(4.74, y, -0.03, 8.36, y + 0.16, 0.68, trim)
  for (const [y, h] of [[0.31, 1.17], [1.91, 4.61], [6.01, 8.28]]) light(side, 7.03, 1.68, y, h, 0.52)
  dormer(side, 2.36)
  gable(side, 6.61, 3.54)
  side.box(10.34, 12.34, -1.26, 11.99, 16.12, -0.32, brick, 0.25)
  for (const y of [13.53, 16.0]) side.box(10.26, y, -1.33, 12.07, y + 0.14, -0.24, trim)
}
