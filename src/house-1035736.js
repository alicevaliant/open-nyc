import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Three roof planes. At the rear the right party wall steps inward, then
// the end splays around the shallow projection in the map footprint.
function mass(f, ring, { front, main, rear, setback, step }) {
  const [[x, z], [r, s]] = ring, scale = (TILE / 4096) ** 2 / f.length
  const pts = ring.map(([a, b]) => [((a - x) * (r - x) + (b - z) * (s - z)) * scale,
    ((a - x) * (z - s) + (b - z) * (r - x)) * scale])
  const [a, b, c, d, e, g, h, i, j] = pts
  const cut = ([x, z], [r, s], t) => [x + (r - x) * (t - z) / (s - z), t]
  const at = ([x, z], y) => [x, y, z]
  const wall = (a, b, y, h, color) => f.face([at(a, y), at(b, y), at(b, h), at(a, h)], color)
  const roof = (y, ...poly) => f.face(poly.map(p => at(p, y)), 0x887f75, 5)
  const l = cut(a, j, -setback), m = cut(b, c, -setback)
  const n = cut(a, j, c[1]), o = cut(a, j, -step), p = cut(d, e, -step)
  for (const [left, right, top] of [[a, l, front], [b, m, front], [l, o, main], [m, c, main],
    [c, d, main], [d, p, main], [p, e, rear], [e, g, rear], [g, h, rear], [h, i, rear],
    [i, j, rear], [j, o, rear]]) wall(left, right, -0.56, top, 0xb3a08a)
  wall(l, m, front, main, 0xb6a694)
  wall(o, p, rear, main, 0x9b8976)
  roof(front, a, b, m, l)
  roof(main, l, m, c, n)
  roof(main, n, c, d)
  roof(main, n, d, p, o)
  roof(rear, o, p, e, i)
  roof(rear, o, i, j)
  roof(rear, i, e, g, h)
  f.box(l[0], main, -setback - 0.32, m[0], 24.58, -setback, 0xb6a694)
  for (const [left, right, end, start, top] of [[1.27, 4.45, 19, 15.35, 28.07], [8.12, 10.86, 20.62, 15.05, 27.1]]) {
    f.box(left, main, -end, right, top - 0.14, -start, 0x9d8a78)
    f.box(left - 0.05, top - 0.14, -end - 0.05, right + 0.05, top, -start + 0.05, 0x85796f, 5)
  }
}

const stone = 0xd4c9b9, ashlar = 0xded5c9, trim = 0xe5dcd0, relief = 0xb7a897
const shade = 0x89796a, iron = 0x312f31, brass = 0xc29b57

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The center mullion continues through each transom.
function sash(f, l, r, y, h, row, center) {
  const door = !row && center, z = door ? -0.48 : -0.2
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], relief, 0, [1, 0.87, 0.58, 0.78][i])
  }
  panel(f, l, y, r, h, z, door ? 0x534234 : row < 2 ? 0x837b70 : 0x636572, door ? 0 : 9.375)
  const m = (l + r) / 2
  for (const x of row || door ? [l, m, r] : [l, r]) {
    const t = door ? 0.07 : 0.042
    f.box(x - t, y, z, x + t, h, z + 0.066, iron)
    if (door && x !== r) {
      f.box(x + 0.11, 0.24, z, x + 0.85, 0.82, z + 0.04, 0x352d2a)
      panel(f, x + 0.09, 0.91, x + 0.86, h - 0.15, z + 0.026, 0x514436, 9.375)
      f.box(x + 0.78, 0.99, z, x + 0.82, 1.34, z + 0.13, brass)
    }
  }
  for (const b of [y, h - 0.09]) f.box(l, b, z, r, b + 0.09, z + 0.08, iron)
  if (row && row < 4) f.box(l, h - 0.84, z, r, h - 0.726, z + 0.086, iron)
  if (!row && !center) return
  for (const s of [-1, 1]) {
    const x = s < 0 ? l - 0.1 : r + 0.1
    f.box(x - 0.1, y, -0.01, x + 0.1, h + 0.16, 0.08, stone)
    f.box(x - 0.045, y, 0.08, x + 0.045, h + 0.12, 0.116, trim)
  }
  f.box(l - 0.21, h, -0.04, r + 0.21, h + 0.18, 0.123, trim)
  if (row > 1 && !(center && row === 2)) {
    f.box(l - 0.27, y - 0.14, -0.01, r + 0.27, y, 0.27, stone)
    f.box(l - 0.29, y - 0.04, -0.01, r + 0.29, y, 0.32, trim)
    for (const x of [l, r]) f.box(x - 0.09, y - 0.26, 0, x + 0.09, y - 0.14, 0.18, relief)
  }
}

function cornice(f, l, r, h, out, teeth = false) {
  f.box(l + 0.08, h - 0.35, -0.015, r - 0.08, h - 0.16, out * 0.73, relief)
  f.box(l + 0.05, h - 0.16, -0.015, r - 0.05, h - 0.067, out * 0.89, stone)
  f.box(l, h - 0.067, -0.015, r, h, out, trim)
  if (teeth) for (let x = l + 0.12; x < r - 0.14; x += 0.164) {
    f.box(x, h - 0.294, out * 0.73, x + 0.085, h - 0.16, out * 0.835, stone)
  }
}

function hood(f, x, y) {
  const point = (i, dy, z) => {
    const t = (i - 8) / 8
    return [x + 1.22 * t, y + dy + 0.45 * (1 - t * t), z]
  }
  for (let i = 0; i < 16; i++) {
    f.face([point(i, 0, 0.15), point(i + 1, 0, 0.15), [x, y, 0.15]], relief)
    for (const [lo, hi, d] of [[0, 0.106, 0.23], [0.106, 0.17, 0.32]]) {
      f.face([point(i, lo, d), point(i + 1, lo, d), point(i + 1, hi, d), point(i, hi, d)], trim)
      for (const dy of [lo, hi]) {
        f.face([point(i, dy, d), point(i + 1, dy, d), point(i + 1, dy, 0), point(i, dy, 0)], dy === 0 ? shade : stone)
      }
    }
  }
}

function elevation(f, { crown, front, setback }) {
  const w = f.length
  const rows = [
    [0, 3.14, [[1.72, 3.26], [4.58, 6.49], [7.72, 9.21]]],
    [4.35, 7.8, [[1.58, 3.1], [4.62, 6.19], [7.74, 9.38]]],
    [9.76, 12.18, [[1.51, 3.05], [4.7, 6.31], [7.72, 9.17]]],
    [14.05, 16.16, [[1.54, 3.04], [4.74, 5.99], [7.84, 8.93]]],
    [17.95, 19.64, [[1.73, 2.94], [4.71, 5.94], [7.84, 8.98]]],
  ]
  let base = -0.56
  rows.forEach(([bottom, h, bays], row) => {
    const color = row ? ashlar : stone
    const y = row === 2 ? 9.2 : bottom
    panel(f, 0, base, w, y, 0, color)
    let last = 0
    bays.forEach(([l, r], i) => {
      const center = i === 1, sill = center ? y : bottom
      panel(f, last, y, l, h, 0, color)
      if (sill > y) panel(f, l, y, r, sill, 0, color)
      sash(f, l, r, sill, h, row, center)
      if (!row) {
        for (let b = 0.37; b < h; b += 0.45) panel(f, last, b, l, b + 0.034, 0.006, shade)
      } else if (row < 4) {
        const x = (l + r) / 2, half = [0, 1.46, 1.24, 1.04][row]
        const head = [0, 9.2, 13.03, 16.74][row]
        f.box(l - 0.2, h + 0.18, 0, r + 0.2, head - 0.35, 0.119, stone)
        cornice(f, x - half, x + half, head, row === 1 ? center ? 0.87 : 0.53 : 0.36, row === 1)
        if (row === 2 && center) hood(f, x, head)
        if (row === 1) for (const t of [x - 1.12, x + 1.12]) {
          f.box(t - 0.078, y, 0, t + 0.078, 8.86, 0.185, stone)
          bracket(f, t, 8.85, 0.4)
        }
      }
      last = r
    })
    panel(f, last, y, w, h, 0, color)
    if (!row) for (let b = 0.37; b < h; b += 0.45) panel(f, last, b, w, b + 0.034, 0.006, shade)
    base = h
  })
  panel(f, 0, base, w, crown, 0, ashlar)
  for (const x of [0, w - 0.73]) {
    for (let y = 4.25; y < 20.45; y += 0.43) f.box(x, y, 0, x + 0.73, y + 0.38, 0.1, stone)
    const edge = x ? w - 0.14 : 0
    f.box(edge, 0, 0, edge + 0.14, 20.36, 0.144, trim)
  }
  cornice(f, 0, w, 17.71, 0.32, true)
  cornice(f, 0, w, 21, 0.81, true)
  for (let x = 0.32; x < w - 0.2; x += 0.431) f.box(x - 0.09, 20.39, 0, x + 0.09, 20.66, 0.46, stone)
  f.box(0, front, -0.34, w, crown, -0.01, stone)
  for (const x of [0.06, w - 0.2]) f.box(x, front, -setback, x + 0.21, crown, -0.34, stone)
  f.box(0, crown - 0.13, -0.36, w, crown, 0.11, trim)
}

// Pierced stone and the thinner iron rail above use different motifs.
function ringlet(f, x, y, z, radius, color, thickness) {
  function p(i, r) {
    return [x + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r, z]
  }
  for (let i = 0; i < 12; i++) {
    f.face([p(i, radius), p(i + 1, radius), p(i + 1, radius - thickness), p(i, radius - thickness)], color)
  }
}

function bracket(f, x, y, depth) {
  const t = depth * 0.24
  f.box(x - t, y - depth, 0, x + t, y, depth * 0.43, relief)
  f.box(x - t, y - depth * 0.54, 0, x + t, y, depth * 0.84, stone)
  f.box(x - t - 0.05, y - 0.09, 0, x + t + 0.05, y, depth, trim)
  ringlet(f, x, y - depth * 0.31, depth * 0.85, t, shade, t * 0.22)
  ringlet(f, x, y - depth * 0.31, depth * 0.86, t * 0.69, trim, t * 0.2)
}

function balcony(f) {
  cornice(f, 0.52, 10.44, 4.34, 1.04)
  f.box(0.51, 4.34, 0.81, 10.45, 4.53, 1.02, stone)
  for (const x of [0.92, 3.99, 6.98, 10.01]) {
    bracket(f, x, 4, 0.91)
    f.box(x - 0.2, 4.51, 0.76, x + 0.2, 5.16, 1.04, stone)
    f.box(x - 0.14, 4.57, 1.04, x + 0.14, 5.11, 1.07, relief)
  }
  for (const x of [2.46, 5.49, 8.49]) {
    for (let i = -3; i <= 3; i++) {
      const p = x + i * 0.364
      ringlet(f, p, 4.84, 0.97, 0.325, relief, 0.076)
      ringlet(f, p, 4.84, 0.99, i ? 0.152 : 0.23, trim, 0.07)
    }
    if (x === 5.49) ringlet(f, x, 3.66, 0.15, 0.34, relief, 0.115)
  }
  f.box(0.55, 5.15, 0.75, 10.42, 5.26, 1.07, relief)
  f.box(0.53, 5.26, 0.734, 10.44, 5.33, 1.09, trim)
  for (const x of [0.65, 10.34]) {
    f.box(x - 0.09, 4.34, 0, x + 0.09, 5.27, 0.79, stone)
    f.box(x - 0.13, 5.27, 0, x + 0.13, 5.33, 0.75, trim)
  }
  for (const x of [4.07, 6.74]) {
    for (let i = 0; i < 5; i++) f.box(x, 9.2, 0.18 * i, x + 0.044, 10.14, 0.18 * i + 0.04, iron)
    f.box(x, 10.14, 0, x + 0.044, 10.18, 0.84, iron)
  }
  for (let i = 0; i <= 14; i++) {
    const x = 4.09 + 0.19 * i
    f.box(x, 9.2, 0.78, x + 0.024, 10.14, 0.81, iron)
    if (!(i % 2)) ringlet(f, x, 9.69, 0.83, 0.286, iron, 0.044)
  }
  ringlet(f, 5.425, 9.69, 0.838, 0.22, brass, 0.044)
  for (const y of [9.27, 10.13]) f.box(4.07, y, 0.76, 6.79, y + 0.056, 0.86, iron)
}

function fence(f) {
  for (const [l, r] of [[0.34, 4.49], [6.62, 10.51]]) {
    f.box(l, -0.25, 0.9, r, 0.19, 1.2, relief)
    for (const y of [0.27, 1.84, 1.95]) f.box(l, y, 1, r, y + 0.045, 1.09, iron)
    for (let x = l; x < r; x += 0.151) {
      f.box(x, 0.16, 1.01, x + 0.038, 2.03, 1.05, iron)
      f.face([[x - 0.025, 2.02, 1.05], [x + 0.062, 2.02, 1.05], [x + 0.018, 2.17, 1.05]], brass)
    }
  }
  for (const x of [1.34, 9.76]) {
    f.box(x - 0.22, -0.24, 0.82, x + 0.22, 2.32, 1.27, stone)
    f.box(x - 0.29, 2.32, 0.75, x + 0.29, 2.49, 1.36, trim)
    f.box(x - 0.055, 2.49, 1, x + 0.055, 2.82, 1.1, iron)
    f.box(x - 0.13, 2.82, 0.92, x + 0.13, 3.18, 1.18, 0x625c53)
    f.box(x - 0.19, 3.18, 0.86, x + 0.19, 3.27, 1.24, iron)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit)
  elevation(f, fit)
  balcony(f)
  fence(f)
}
