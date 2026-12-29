import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xdbcdb9, cream = 0xeee4d2, ash = 0xb7a996, shadow = 0x84786d
const green = 0x659183, bronze = 0x473e32, glass = 0x475667
const deck = 29.68 // Preserve the map equipment datum outside the measured north strip.

function panel({ face }, l, b, r, h, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], tint, kind)
}

function mass(f, ring, fit) {
  const { length: w, face } = f
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const plan = ring.map(([x, z]) => [scale * ((x - a[0]) * u + (z - a[1]) * v),
    scale * ((z - a[1]) * u - (x - a[0]) * v)])
  const pt = ([x, z], y) => [x, y, z]
  for (let i = 1; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length]
    const h = i === 1 || i === plan.length - 1 ? fit.cornice : deck
    face([pt(p, -1.4), pt(q, -1.4), pt(q, h), pt(p, h)], stone, 0, i > 7 ? 0.84 : 0.96)
  }
  const top = plan.slice(2), tris = earcut(top.flat())
  for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(k => pt(top[k], deck)), 0x85817d, 5)
  // Set back the roof strip before the first mapped rooftop units. It stops short of them.
  const profile = [[-1.16, fit.cornice], [-1.16, fit.attic], [-4.95, fit.attic], [-8, fit.ridge],
    [-13.8, fit.ridge], [-13.8, deck], [-1.16, deck]]
  for (let i = 0; i < profile.length - 2; i++) {
    const [z, y] = profile[i], [d, h] = profile[i + 1]
    face([[0, y, z], [w, y, z], [w, h, d], [0, h, d]], i === 0 ? stone : i === 2 ? 0x976b57 : green, i ? 5 : 0)
    if (i > 0 && i < 4) for (const x of [0, w]) {
      face([[x, deck, z], [x, deck, d], [x, h, d], [x, y, z]], ash)
    }
  }
  for (const x of [0, w]) face([[x, fit.cornice, -1.16], [x, fit.cornice, -1.84], [x, deck, -1.84], [x, deck, -1.16]], ash)
  for (let x = 2.4; x < w - 1; x += 4.42) {
    const arch = (t, r, z) => [x + r * Math.cos(t), 33 + r * Math.sin(t), z]
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8
      face([arch(a, 1.12, -4.88), arch(b, 1.12, -4.88), arch(b, 1.46, -4.81), arch(a, 1.46, -4.81)], green)
      face([arch(a, 1.12, -4.88), arch(b, 1.12, -4.88), [x, 33, -4.88]], 0x334f4d)
      face([arch(a, 1.46, -4.81), arch(b, 1.46, -4.81), arch(b, 1.46, -6.39), arch(a, 1.46, -6.39)], green)
    }
    f.box(x - 1.48, fit.attic, -5.42, x + 1.48, 33.01, -4.81, green)
  }
}

// Window surrounds stand on the stone backing. Project only the two deep pediment ridges.
function windowBay(f, x, bottom, top, z, width, gable = false) {
  const { face } = f, l = x - width / 2, r = x + width / 2
  panel(f, l - 0.25, bottom - 0.18, r + 0.25, top + 0.26, z + 0.02, cream)
  panel(f, l - 0.12, bottom, r + 0.12, top + 0.11, z + 0.04, shadow)
  panel(f, l, bottom + 0.08, r, top, z + 0.069, glass, 9.375)
  panel(f, x - 0.055, bottom + 0.08, x + 0.055, top, z + 0.085, bronze)
  panel(f, l, top - 0.65, r, top - 0.55, z + 0.094, bronze)
  for (const a of [l - 0.19, r + 0.19]) {
    face([[a, bottom, z], [a, top, z], [a, top, z + 0.22], [a, bottom, z + 0.22]], ash)
    panel(f, a - 0.076, bottom, a + 0.076, top + 0.16, z + 0.22, stone)
  }
  if (!gable) return
  f.box(l - 0.46, top + 0.24, z, r + 0.46, top + 0.46, z + 0.54, cream)
  face([[l - 0.41, top + 0.46, z + 0.23], [r + 0.41, top + 0.46, z + 0.23], [x, top + 1.09, z + 0.23]], ash)
  for (const end of [l - 0.47, r + 0.47]) {
    face([[end, top + 0.44, z + 0.55], [x, top + 1.09, z + 0.55], [x, top + 1.31, z + 0.55], [end, top + 0.66, z + 0.55]], cream)
    face([[end, top + 0.66, z + 0.55], [x, top + 1.31, z + 0.55], [x, top + 1.31, z], [end, top + 0.66, z]], stone)
  }
}

function column({ face, box }, x, z, full) {
  const n = full ? 12 : 8
  const p = (i, y, r) => [x + r * Math.cos(2 * Math.PI * i / n), y, z + r * Math.sin(2 * Math.PI * i / n)]
  const profile = [[6.89, 1.01], [7.26, 1.01], [7.5, 0.86], [20.94, 0.75], [21.86, 1.07], [22.16, 1.11]]
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([p(i, ...a), p(i + 1, ...a), p(i + 1, ...b), p(i, ...b)], j === 4 ? ash : stone, 0,
        0.86 + 0.19 * Math.sin((i + 0.5) * 2 * Math.PI / n - 0.82))
    }
    if (i < n / 2) face([p(i, 21.92, 1.21), p(i + 1, 21.92, 1.21), p(i + 0.5, 21.06, 0.94)], cream)
  }
  box(x - 1.09, 6.58, z - 1.07, x + 1.09, 6.9, z + 1.07, ash)
  box(x - 1.18, 22.14, z - 1.15, x + 1.18, 22.56, z + 1.15, cream)
}

function bands(f, z, cornice, full) {
  const { box, length: w } = f
  const spans = full ? [[0, w / 2 - 3.05], [w / 2 + 3.05, w]] : [[0, w]]
  for (const [y, h, t, tint] of [[5.46, 5.72, 0.44, ash], [6.37, 6.71, 0.92, cream],
    [22.42, 23, 1.65, stone], [23, 24.91, 1.28, ash], [24.9, 25.23, 1.72, cream],
    [25.48, cornice, 2, stone]]) {
    for (const [a, b] of y < 7 ? spans : [[0, w]]) box(a, y, z - 0.96, b, h, z + t, tint)
  }
  for (let i = 0; i < 15; i++) {
    for (const [a, b] of spans) panel(f, a, i * 0.36 + 0.1, b, i * 0.36 + 0.155, z + 0.014, shadow)
  }
  for (let x = 0.2; x < w - 0.34; x += full ? 0.88 : 1.34) {
    box(x, 25.23, z + 0.7, x + 0.28, 25.48, z + 1.83, stone)
  }
  if (full) for (let x = 1.4; x < w - 1; x += 2.78) {
    for (let i = 0; i < 10; i++) {
      const rim = j => [x + 0.54 * Math.cos(j * Math.PI / 5), 23.96 + 0.54 * Math.sin(j * Math.PI / 5), z + 1.29]
      f.face([rim(i), rim(i + 1), [x, 23.96, z + 1.47]], stone)
    }
  }
}

function north(f, fit) {
  const { length: w, face, box } = f, c = w / 2, r = 3.05
  panel(f, 0, -1.4, c - r, 6.58, -0.32, stone)
  panel(f, c + r, -1.4, w, 6.58, -0.32, stone)
  panel(f, 0, 6.58, c - r, fit.cornice, -0.92, 0xc6b9a8)
  panel(f, c + r, 6.58, w, fit.cornice, -0.92, 0xc6b9a8)
  for (const x of [1.8, 4.36, 10.06, 15.68, 21.26, 23.68]) {
    for (const center of [x, w - x]) column(f, center, 0.08, true)
  }
  for (const x of [7.2, 12.87, 18.46, w - 18.46, w - 12.87, w - 7.2]) {
    windowBay(f, x, 0.94, 4.59, -0.32, 2.15)
    windowBay(f, x, 7.78, 11.74, -0.92, 2.19, true)
    windowBay(f, x, 14, 16.95, -0.92, 1.98)
    windowBay(f, x, 18.74, 21.2, -0.92, 2.04)
    windowBay(f, x, 27.01, 29.64, -1.16, 1.92)
  }
  for (const x of [c - 1.23, c + 1.23]) {
    windowBay(f, x, 17.16, 21.07, -0.92, 1.78)
    windowBay(f, x, 27.01, 29.64, -1.16, 1.63)
  }
  // The center arch continues below the spring without crossing the plinth courses.
  const spring = 12.24
  const arc = (i, radius, z) => [c + radius * Math.cos(Math.PI * i / 28), spring + radius * Math.sin(Math.PI * i / 28), z]
  for (let i = 0; i < 28; i++) {
    const a = arc(i, r, -0.92), b = arc(i + 1, r, -0.92)
    face([a, b, [b[0], fit.cornice, -0.92], [a[0], fit.cornice, -0.92]], 0xc6b9a8)
    face([a, b, arc(i + 1, r, -2.83), arc(i, r, -2.83)], shadow)
    face([arc(i, r, -2.83), arc(i + 1, r, -2.83), [c, spring, -2.83]], 0x26333b, 9.375)
    face([arc(i, r, -0.88), arc(i + 1, r, -0.88), arc(i + 1, r + 0.53, -0.61), arc(i, r + 0.53, -0.61)], i % 2 ? ash : cream)
  }
  panel(f, c - r, -1.4, c + r, spring, -2.83, 0x283139, 9.375)
  for (const x of [c - r, c + r]) face([[x, -1.4, -0.31], [x, spring, -0.31], [x, spring, -2.83], [x, -1.4, -2.83]], ash)
  for (let i = -2; i <= 2; i++) box(c + i - 0.06, 2.65, -2.82, c + i + 0.06, spring, -2.63, bronze)
  for (const y of [6.59, 9.38, 12.13]) box(c - r, y, -2.82, c + r, y + 0.11, -2.62, bronze)
  bands(f, -0.32, fit.cornice, true)
  box(0, 30.15, -1.58, w, 30.52, -0.64, cream)
  box(0, 32.09, -1.35, w, fit.attic, -0.77, green)
  // Rhythmic projecting sculpture blocks and central shield above the attic.
  for (const x of [1.8, 4.36, 10.06, 15.68, 21.26, 23.68]) {
    for (const a of [x, w - x]) {
      box(a - 0.72, fit.cornice, -1.22, a + 0.72, 26.87, -0.04, ash)
      box(a - 0.48, 26.87, -1.16, a + 0.48, 29.52, -0.22, shadow)
      box(a - 0.74, 29.16, -1.1, a + 0.74, 29.88, -0.12, ash)
    }
  }
  for (const side of [-1, 1]) {
    face([[c, 30.33, 0], [c + side * 2.23, 32.29, -0.46], [c + side * 1.66, 34.79, -0.39], [c, 35.63, 0]], ash)
    face([[c, 31.09, 0.1], [c + side * 1.61, 32.44, -0.22], [c + side * 1.27, 34.17, -0.19], [c, 34.83, 0.1]], cream)
  }
}

function steps({ box, length: w }) {
  const c = w / 2
  for (let i = 0; i < 8; i++) {
    box(c - 5, -0.4, 3.76, c + 5, 0.145 * (i + 1), 7.18 - 0.41 * i, stone)
    box(c - 5, -0.4, -0.6, c + 5, 1.16 + 0.151 * (i + 1), 3.02 - 0.41 * i, stone)
  }
  box(c - 5, -0.4, 2.93, c + 5, 1.16, 3.77, ash)
  box(c - 3.04, -0.4, -2.84, c + 3.04, 2.48, -0.58, stone)
  for (const x of [3.25, c - 6.31, c + 6.31, w - 3.25]) {
    const end = x < 8 || x > w - 8 ? 3.7 : 6.15
    box(x - 1.43, -0.4, 0, x + 1.43, 0.84, end, ash)
    box(x - 1.2, 0.84, 0, x + 1.2, 3.64, end - 0.18, stone)
    box(x - 1.47, 3.64, -0.13, x + 1.47, 4.27, end, cream)
    box(x - 1.28, 4.27, 0, x + 1.28, 4.89, end - 0.18, ash)
    box(x - 0.85, 4.89, 0, x + 0.85, 5.91, end * 0.71, stone)
    box(x - 0.52, 5.91, 0.18, x + 0.52, 6.92, end * 0.48, ash)
  }
}

function west(batch, ring, fit) {
  for (const i of [3, 5, 7]) {
    const f = rowFrame(batch, ring[i], ring[i + 1], -0.68), w = f.length
    const count = i === 5 ? 11 : 1, pitch = (w - 2.4) / count
    bands(f, 0.01, fit.cornice, false)
    if (i === 5) for (let j = 0; j <= count; j++) column(f, 1.2 + j * pitch, 0.62, false)
    for (let j = 0; j < count; j++) {
      const x = 1.2 + (j + 0.5) * pitch
      windowBay(f, x, 0.94, 4.59, 0.01, 2.2)
      windowBay(f, x, 7.78, 11.74, 0.01, 2.09, true)
      windowBay(f, x, 14, 16.95, 0.01, 1.89)
      windowBay(f, x, 18.74, 21.2, 0.01, 1.94)
      windowBay(f, x, 26.74, 29.14, 0.01, 1.86)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit)
  north(f, fit)
  steps(f)
  west(batch, ring, fit)
}
