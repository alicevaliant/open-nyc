import { rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

const butter = 0xf3db92, ochre = 0xb69b58, seam = 0xa38750, trim = 0xfff8ed,
  shade = 0xb4aa99, glass = 0x435060, iron = 0x292b32, slate = 0x434c5e

function body({ face, length: w }, ring, { roof, pitch, eave }) {
  const [[a, b], [c, d]] = ring
  const k = w / ((c - a) ** 2 + (d - b) ** 2)
  const back = ([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k,
    ((z - b) * (c - a) - (x - a) * (d - b)) * k,
  ]
  const [r, v] = back(ring[2]), [l, u] = back(ring[3])
  const rear = (x, z) => [x, roof + pitch * z, z]
  const top = [[0, roof, 0], [w, roof, 0], rear(r, v), rear(l, u)]
  const base = ([x, , z]) => [x, -0.65, z]
  for (let i = 1; i < 4; i++) {
    const p = top[i], q = top[(i + 1) % 4]
    face([base(p), base(q), q, p], ochre)
  }
  face(top, slate, 5)
  for (const x of [0, w]) face([[x, roof, 0], [x, eave, 0], [x, eave, 0.39]], slate)
  const slope = (y) => 0.39 * (roof - y) / (roof - eave)
  for (let i = 0; i < 12; i++) {
    const h = eave + (roof - eave) * i / 12, t = eave + (roof - eave) * (i + 1) / 12
    let l = 0
    while (l < w) {
      const r = Math.min(w, l + (l === 0 && i % 2 ? 0.198 : 0.396))
      face([[l, h, slope(h)], [r, h, slope(h)], [r, t, slope(t)], [l, t, slope(t)]],
        i % 2 ? 0x536073 : slate, 5, 0.92 + 0.082 * Math.cos(i + 6 * l))
      l = r
    }
  }
}

function dormer(f, x) {
  const { box, face } = f, y = 10.55, bottom = 9.5, z = 0.413
  const arc = (r, i, depth) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16), depth]
  for (let i = 0; i < 16; i++) {
    const p = (r, d) => arc(r, i, d), q = (r, d) => arc(r, i + 1, d)
    face([[x, y, z], p(0.38, z), q(0.38, z)], glass, 9.375)
    face([p(0.38, z), q(0.38, z), q(0.38, 0.55), p(0.38, 0.55)], shade)
    face([p(0.38, 0.55), q(0.38, 0.55), q(0.51, 0.55), p(0.51, 0.55)], trim)
    face([p(0.51, 0.55), q(0.51, 0.55), q(0.51, -0.03), p(0.51, -0.03)], slate, 5)
  }
  face([[x - 0.38, bottom, z], [x + 0.38, bottom, z], [x + 0.38, y, z], [x - 0.38, y, z]], glass, 9.375)
  for (const u of [x - 0.51, x + 0.38]) box(u, bottom, 0, u + 0.13, y, 0.55, trim)
  box(x - 0.53, bottom - 0.07, 0.32, x + 0.53, bottom, 0.61, trim)
  for (const h of [10.17, 10.49]) box(x - 0.38, h, z, x + 0.38, h + 0.034, 0.48, trim)
  box(x - 0.023, bottom, z, x + 0.023, 10.2, 0.5, trim)
  for (const u of [x - 0.138, x + 0.11]) box(u, 10.2, z, u + 0.028, 10.9, 0.46, trim)
}

// Each board stops at the actual reveals instead of crossing the glass.
function boards({ face, length: w }, openings) {
  const board = (l, r, y, t) => {
    face([[l, y, 0.028], [r, y, 0.028], [r, t, 0], [l, t, 0]], butter)
    face([[l, y, 0], [r, y, 0], [r, y, 0.028], [l, y, 0.028]], seam)
  }
  for (let i = 0; i < 66; i++) {
    const y = 1.5 + 0.117 * i, t = y + 0.117
    let l = 0
    for (const [a, b, r, h] of openings) {
      if (t <= b || y >= h) continue
      board(l, a, y, t)
      l = r
    }
    board(l, w, y, t)
  }
}

function trimOpening(f, [l, b, r, t], deep) {
  const { box, face } = f, z = deep ? -0.27 : -0.17
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], glass, 9.375)
  for (const x of [l - 0.148, r]) {
    box(x, b - 0.13, z, x + 0.148, t + 0.108, 0.093, shade)
    box(x + 0.015, b - 0.12, 0.08, x + 0.137, t + 0.093, 0.136, trim)
  }
  trimBands(f, l, r, [
    [b - 0.142, b, 0.15, z, 0.17, trim],
    [t, t + 0.124, 0.15, z, 0.14, trim],
    [t + 0.124, t + 0.174, 0.204, -0.03, 0.191, shade],
    [t + 0.174, t + 0.211, 0.23, -0.058, 0.235, trim],
  ])
}

function sash(f, bounds) {
  const { box } = f, [l, b, r, t] = bounds
  trimOpening(f, bounds, false)
  const x = (l + r) / 2, y = (b + t) / 2
  box(x - 0.018, b, -0.17, x + 0.018, t, -0.124, trim)
  for (const v of [b - 0.002, y - 0.03, t - 0.045]) box(l, v, -0.17, r, v + 0.05, -0.092, shade)
  for (const u of [l, r - 0.036]) box(u, b, -0.17, u + 0.036, t, -0.112, trim)
}

function entry(f, bounds, landing) {
  const { box, face } = f, [l, b, r, t] = bounds
  trimOpening(f, bounds, true)
  const x = (l + r) / 2, h = t - 0.51
  box(l, h - 0.067, -0.27, r, h, 0.075, trim)
  for (let i = 1; i <= 4; i++) {
    const u = l + i * (r - l) / 5
    box(u - 0.013, h, -0.27, u + 0.013, t, -0.19, trim)
  }
  box(l, t - 0.262, -0.27, r, t - 0.232, -0.155, trim)
  for (const u of [l, x]) {
    const v = u + x - l
    box(u + 0.01, b, -0.265, v - 0.01, h - 0.067, -0.168, iron)
    for (const [y, top] of [[b + 0.12, b + 0.89], [b + 1.02, h - 0.23]]) {
      box(u + 0.076, y, -0.17, v - 0.076, top, -0.133, 0x514e44)
      box(u + 0.097, y + 0.021, -0.133, v - 0.097, top - 0.021, -0.113, iron)
    }
  }
  box(l - 0.2, t + 0.22, -0.02, r + 0.2, t + 0.55, 0.23, trim)
  for (const u of [l - 0.149, r]) {
    box(u, t - 0.04, 0.143, u + 0.148, t + 0.52, 0.31, shade)
    box(u - 0.018, t + 0.34, 0.12, u + 0.165, t + 0.51, 0.383, trim)
  }
  box(l - 0.238, t + 0.55, -0.02, r + 0.238, t + 0.64, 0.455, trim)
  box(l - 0.25, t + 0.64, -0.02, r + 0.25, t + 0.71, 0.49, slate)
  // The photograph cuts through the doorway. Use a plain approach rather
  // than continue the obscuring foliage or invent basement openings.
  const step = landing / 9
  box(l - 0.19, -0.47, -0.26, r + 0.19, landing, 0.78, shade)
  for (let i = 1; i < 9; i++) {
    const z = 0.78 + 0.233 * i
    box(l - 0.19, -0.46, z - 0.233, r + 0.19, landing - step * i, z, shade)
  }
  for (const u of [l - 0.16, r + 0.13]) {
    for (let i = 0; i <= 8; i += 2) {
      const z = 0.78 + i * 0.233, y = landing - i * step
      box(u, y - 0.074, z - 0.04, u + 0.032, y + 0.91, z, iron)
    }
    for (const p of [u, u + 0.032]) face([[p, landing + 0.88, 0.74], [p, step + 0.88, 2.644],
      [p, step + 0.93, 2.644], [p, landing + 0.93, 0.74]], iron)
  }
}

function cornice(f, h) {
  const { box, length: w } = f
  corniceBands(f, 0, w, h - 0.8, [
    [h - 0.23, -0.02, 0.077, trim],
    [h - 0.07, -0.03, 0.4, trim],
    [h, -0.06, 0.462, slate],
  ])
  for (let i = 0; i <= 3; i++) {
    const x = 0.137 + i * (w - 0.274) / 3
    box(x - 0.054, h - 0.76, 0.064, x + 0.054, h - 0.23, 0.236, shade)
    for (const y of [h - 0.73, h - 0.61, h - 0.49, h - 0.37])
      box(x - 0.061, y, 0.225, x + 0.061, y + 0.075, 0.317, trim)
    if (i < 3) for (const u of [x + 0.54, x + 1.12]) box(u, h - 0.34, 0.06, u + 0.071, h - 0.23, 0.302, shade)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { roof, eave, windows, door, dormers, landing } = fit
  body(f, ring, fit)
  f.box(0, -0.59, -0.25, f.length, 1.5, 0.041, shade)
  boards(f, [...windows, door])
  for (const bounds of windows) sash(f, bounds)
  entry(f, door, landing)
  cornice(f, eave)
  f.box(0, roof - 0.067, -0.12, f.length, roof + 0.04, 0.058, iron)
  for (const x of dormers) dormer(f, x)
}
