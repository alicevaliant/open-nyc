import { lettering } from './lettering.js'
import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function skin({ face }, outline, openings, color) {
  const vertices = outline.slice(), holes = []
  for (const loop of openings) {
    holes.push(vertices.length)
    vertices.push(...loop)
  }
  const index = earcut(vertices.flat(), holes)
  for (let i = 0; i < index.length; i += 3)
    face(index.slice(i, i + 3).map(k => [...vertices[k], 0]), color)
}

// The shallow street roof drains back to a higher, cross-sloping hall.
// Keep both party walls on the mapped edges, including the west taper.
function shell({ face, box, length: w }, ring, fit) {
  const [[a, b], [c, d]] = ring, scale = (TILE / 4096) ** 2 / w
  const [, , right, left] = ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * scale,
    ((x - a) * (d - b) - (z - b) * (c - a)) * scale,
  ])
  const { eave, fall, join, ridge, peak, slope, gutter, raised } = fit
  const end = eave - fall * join
  const l = left[0] * join / left[1], r = w + (right[0] - w) * join / right[1]
  function wall(p, q) {
    face([p, q, [q[0], -0.65, q[2]], [p[0], -0.65, p[2]]], brick, 0, 0.87)
  }
  for (const [start, mid, back] of [[0, l, left], [w, r, right]]) {
    wall([start, eave, 0], [mid, end, -join])
    wall([mid, gutter, -join], [back[0], gutter, -back[1]])
  }
  face([[0, eave, 0], [w, eave, 0], [r, end, -join], [l, end, -join]], tar, 5)
  const half = (peak - gutter) / slope
  function strip(a, b) {
    const depth = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    return [[a[0], gutter, -a[1]], [ridge - half, gutter, -depth(ridge - half)],
      [ridge, peak, -depth(ridge)], [ridge + half, gutter, -depth(ridge + half)], [b[0], gutter, -b[1]]]
  }
  const near = strip([l, join], [r, join]), far = strip(left, right)
  for (let i = 0; i < 4; i++) {
    const p = near[i], q = near[i + 1]
    face([p, q, far[i + 1], far[i]], tar, 5, i === 1 ? 1.1 : 0.93)
    face([p, q, [q[0], end, -join], [p[0], end, -join]], brick)
    wall(far[i], far[i + 1])
  }
  for (const [u, v, near, far, h] of raised) box(u, 8.8, -far, v, h, -near, 0x86796c, 5)
}

const brick = 0xb45552, tar = 0x716962, red = 0x923f42, iron = 0x28262c,
  cream = 0xf3e9da, shadow = 0x97887d, gold = 0xd59953, dark = 0x593831

function opening(f, l, r, b, t, raised, door) {
  const { box } = f
  const z = door ? -0.25 : -0.18
  const top = raised ? t - 0.52 : t
  box(l, b, z, l + 0.08, t, -0.035, cream)
  box(r - 0.08, b, z, r, t, -0.035, cream)
  box(l, t - 0.09, z, r, t, 0, shadow)
  box(l, b, z, r, b + 0.07, 0, cream)
  if (raised) {
    panel(f, l, top, r, t, z, 0x443b36, 9.375)
    for (const y of [top, t - 0.16]) box(l, y, z, r, y + 0.063, -0.028, cream)
    for (const i of [1, 2]) {
      const x = l + (r - l) * i / 3
      box(x - 0.014, top, z, x + 0.014, t - 0.12, z + 0.05, cream)
    }
  }
  if (door) {
    panel(f, l, b, r, top, z, 0xd7cabb)
    for (const [y, h] of [[2.17, 0.48], [2.73, 1.18], [3.99, 0.19]]) {
      if (y + h > top) continue
      for (const x of [l + 0.14, (l + r) / 2 + 0.04])
        box(x, y, z, x + (r - l) / 2 - 0.18, y + h, z + 0.04, cream)
    }
    box(r - 0.16, b + 0.87, z, r - 0.12, b + 1.13, z + 0.11, dark)
    return
  }
  const base = raised ? b + 0.31 : b
  if (raised) box(l, b, z, r, base, -0.064, cream)
  panel(f, l, base, r, top, z, b < 1 ? 0x392e2e : 0x655b59, 9.375)
  for (let i = 0; i <= 4; i++) {
    const y = base + (top - base - 0.07) * i / 4
    box(l, y, z, r, y + (i % 2 ? 0.024 : 0.06), z + 0.065, cream)
  }
  for (const i of [1, 2]) {
    const x = l + (r - l) * i / 3
    box(x - 0.011, base, z, x + 0.011, top, z + 0.045, cream)
  }
  if (b > 6) {
    box(l - 0.07, b - 0.066, -0.02, r + 0.07, b + 0.07, 0.125, cream)
    box(l - 0.13, t + 0.22, -0.01, r + 0.13, t + 0.29, 0.093, red)
    box(l - 0.16, t + 0.29, -0.01, r + 0.16, t + 0.33, 0.141, brick)
  }
}

function elevation(f, fit) {
  const { box, length: w } = f, holes = []
  function cut(l, r, b, t, raised, door) {
    holes.push([[l, b], [r, b], [r, t], [l, t]])
    opening(f, l, r, b, t, raised, door)
  }
  for (const [l, r] of fit.upper) cut(l, r, 6.31, 8.33)
  fit.main.forEach(([l, r, t], i) => {
    const end = i === 0 || i === 5
    cut(l, r, 2.05, t, true, end)
    if (i < 5) cut(l, r, end ? 0.03 : 0.1, end ? 1.69 : 1.38, false, end)
  })
  skin(f, [[0, -0.65], [w, -0.65], [w, fit.eave], [0, fit.eave]], holes, brick)
  // A stepped-out central join separates the two runs of consoles.
  box(0, 9.05, -0.14, w, 10, 0.079, 0xc4b6a9)
  for (const [y, h, out] of [[9.05, 0.07, 0.14], [9.15, 0.045, 0.12], [9.73, 0.08, 0.23],
    [9.81, 0.17, 0.33], [9.98, 0.07, 0.39], [10.05, 0.12, 0.44]])
    box(0, y, -0.16, w, y + h, out, cream)
  const consoles = [0.17, 1.82, 3.56, 5.25, 5.91, 7.65, 9.35, 10.99]
  consoles.forEach((x, i) => {
    for (const [y, h, a, out] of [[8.98, 0.13, 0.08, 0.15], [9.11, 0.34, 0.109, 0.21],
      [9.45, 0.16, 0.125, 0.29], [9.61, 0.17, 0.16, 0.357]])
      box(x - a, y, 0.062, x + a, y + h, out, cream)
    if (!i || i === 4) return
    for (const j of [1, 2]) {
      const u = x - (x - consoles[i - 1]) * j / 3
      box(u - 0.12, 9.6, 0.06, u + 0.12, 9.73, 0.25, cream)
    }
  })
}

// Narrow straps seen in projection: rail diagonals and the two flag staffs.
function strap({ face }, l, b, z, r, t, d, a, color = iron) {
  const k = a / Math.hypot(t - b, r - l), x = (t - b) * k, y = (l - r) * k
  face([[l - x, b - y, z], [r - x, t - y, d], [r + x, t + y, d], [l + x, b + y, z]], color)
}

function stairs(f) {
  const { box, length: w } = f
  box(0, 1.88, -0.02, w, 2.05, 0.81, iron)
  function railing(l, r, b, t, z, n) {
    strap(f, l, b + 1, z, r, t + 1, z, 0.022)
    for (let j = 0; j <= n; j++) {
      const x = l + j * (r - l) / n, y = b + j * (t - b) / n
      const a = j === 0 || j === n ? 0.037 : 0.012
      box(x - a, y - 0.11, z - a, x + a, y + 1.02, z + a, iron)
      if (j % 2) box(x - 0.04, y + 0.45, z - 0.024, x + 0.04, y + 0.51, z + 0.024, iron)
    }
  }
  railing(1.81, w - 1.81, 2.05, 2.05, 0.774, 42)
  for (const s of [1, -1]) {
    const at = x => s === 1 ? x : w - x
    const step = (l, y, r, h) => box(at(l), y, 0.81, at(r), h, 1.68, iron)
    step(0, 1.84, 1.81, 2.05)
    for (const x of [0.06, 1.74]) box(at(x) - 0.042, -0.21, 1.57, at(x) + 0.042, 1.88, 1.67, iron)
    railing(at(0.06), at(1.81), 2.05, 2.05, 1.64, 9)
    for (let j = 1; j < 12; j++) {
      const y = 2.05 * (1 - j / 12)
      step(1.81 + (j - 1) * 0.23, y - 0.06, 1.81 + j * 0.23, y)
    }
    for (const z of [0.84, 1.64]) {
      strap(f, at(1.81), 1.93, z, at(4.39), -0.01, z, 0.133)
      railing(at(1.81), at(4.39), 2.05, 0.11, z, 12)
    }
  }
  box(4.39, 1, 1.57, w - 4.39, 1.046, 1.614, iron)
  for (let j = 0; j < 3; j++) {
    const l = 4.39 + j * (w - 8.78) / 3, r = l + (w - 8.78) / 3
    box(l - 0.02, -0.1, 1.57, l + 0.02, 1.01, 1.614, iron)
    strap(f, l, 0, 1.59, r, 1, 1.59, 0.016)
    strap(f, r, 0, 1.59, l, 1, 1.59, 0.016)
  }
}

function emblems(f) {
  const { box, face } = f
  for (const x of [1.6, 9.3]) {
    box(x - 0.075, 4.4, 0, x + 0.075, 4.82, 0.2, iron)
    box(x - 0.13, 4.67, 0.09, x + 0.13, 4.75, 0.32, iron)
    panel(f, x - 0.064, 4.49, x + 0.064, 4.66, 0.206, 0xd3b984)
  }
  for (const [name, b, h] of [['MAGYAR HAZ', 5.66, 0.39], ['HUNGARIAN HOUSE', 5.24, 0.21]]) {
    box(4.23, b, 0, 6.94, b + h, 0.07, dark)
    panel(f, 4.25, b + 0.02, 6.92, b + h - 0.02, 0.077, gold)
    lettering(f, name, 5.585, b + 0.04, 0.085, 2.39, h - 0.084, dark, 1, 0)
  }
  strap(f, 6.31, 6.01, 0.087, 6.37, 6.04, 0.087, 0.014, dark)
  lettering(f, '213', 0.639, 3.95, -0.193, 0.24, 0.113, iron, 1, 0)
  box(5.26, 3.83, 0, 5.72, 4.09, 0.032, dark)
  const ray = (i, r) => [5.54 + r * Math.cos(i * Math.PI / 16), 6.52 + r * Math.sin(i * Math.PI / 16), 0.081]
  for (let i = 0; i < 32; i++) {
    face([[5.54, 6.52, 0.14], ray(i, 0.236), ray(i + 1, 0.236)], i % 2 ? gold : 0xc18549)
    face([ray(i, 0.236), ray(i + 1, 0.236), ray(i, 0.31)], gold)
  }
  for (const [x, y, usa] of [[2.63, 5.92, true], [8.49, 5.84, false]]) {
    strap(f, x, y, 0, x + 0.53, y + 2.37, 1.58, 0.039)
    const p = (s, t) => [x + 0.51 - t * 0.19 + s * (0.53 + t * 0.36),
      y + 2.25 - 1.43 * t - s * (0.43 - t * 0.09), 1.52 - 0.57 * t + 0.17 * Math.sin(6 * s) + 0.07 * t * s]
    const n = usa ? 13 : 3
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
      const l = j / 5, r = l + 0.2, a = i / n, b = (i + 1) / n
      const tint = usa ? (i < 7 && j < 2 ? 0x303858 : i % 2 ? cream : 0xa53332)
        : [0xbd3031, cream, 0x326f57][i]
      face([p(l, a), p(r, a), p(r, b), p(l, b)], tint, 0, j === 3 ? 0.8 : 1)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  elevation(f, fit)
  stairs(f)
  emblems(f)
}
