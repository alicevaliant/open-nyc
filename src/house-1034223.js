import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0x92564c, darkBrick = 0x78473f, stone = 0xd6c9b8, cap = 0xecdfcd
const shadow = 0xa49687, iron = 0x373435, cream = 0xebe1ce, roof = 0x776f68
const axis = 30.42

// The low photographed wing is east of the tall central bay. Its axis is
// underneath the 36.57 m return at the front, not at the through-lot centroid.
function envelope(f, ring) {
  const { face, box, length: w } = f
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const scale = TILE / 4096 / Math.hypot(dx, dz)
  const plan = ring.map(([x, z]) => {
    const u = x - ring[0][0], v = z - ring[0][1]
    return [(u * dx + v * dz) * scale, (v * dx - u * dz) * scale]
  })
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(j => [plan[j][0], 14.55, plan[j][1]]), roof, 5)
  }
  for (let i = 1; i < plan.length; i++) {
    const [x, z] = plan[i], [r, t] = plan[(i + 1) % plan.length]
    face([[x, -0.6, z], [r, -0.6, t], [r, 14.55, t], [x, 14.55, z]], darkBrick, 0, 0.85)
  }
  box(0, -0.6, -0.21, 23.3, 14.55, 0, brick)
  box(0, 14.54, -1.88, 14.36, 15.06, 0, shadow)
  // Different setbacks across the full-depth lot. Approximate the mixed
  // strips by shelves; do not carry the photographed aperture grid upstairs.
  function step(l, r, near, far, top) {
    box(l, 14.54, -far, r, top - 0.09, -near, darkBrick)
    box(l, top - 0.09, -far, r, top, -near, roof, 5)
  }
  step(0, 14.36, 1.88, 24, 33.05)
  step(0.13, 4.25, 8.05, 23.9, 39.46)
  step(4.26, 14.34, 6.4, 32, 37.1)
  step(14.36, 23.3, 0, 10.7, 31.73)
  step(14.36, 23.3, 10.7, 34, 35.78)
  step(23.3, 36.68, 14.4, 42.3, 33.4)
  step(4.3, 14.36, 32, 44.2, 29.24)
  step(14.36, 23.3, 34, 44.2, 33.02)
  step(17.45, 22.68, 26.1, 30.5, 40.1)
  step(17.7, 22.41, 40, 44, 41.54)
  step(4.3, 36.68, 44.2, 49.6, 18.6)
  step(4.3, 36.68, 49.6, 56.4, 29.57)
  step(4.3, 36.68, 56.4, 60.67, 21.81)
  return w - axis
}

function panel({ face }, l, y, r, h, z, c, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}

function masonry(f, bounds, openings, z, color) {
  const rect = ([l, y, r, h]) => [[l, y], [r, y], [r, h], [l, h]]
  const corners = [bounds, ...openings].flatMap(rect)
  const idx = earcut(corners.flat(), openings.map((_, i) => 4 * i + 4))
  for (let i = 0; i < idx.length; i += 3) {
    f.face(idx.slice(i, i + 3).map(j => [...corners[j], z]), color)
  }
  for (const op of openings) {
    const loop = rect(op)
    for (let i = 0; i < 4; i++) {
      const p = loop[i], q = loop[(i + 1) % 4]
      f.face([[...p, z], [...q, z], [...q, z - 0.2], [...p, z - 0.2]], i ? shadow : stone, 0, 0.81)
    }
  }
}

function sash(f, op, z, cols, rows) {
  const [l, y, r, h] = op
  panel(f, l, y, r, h, z - 0.19, 0x44505a, 9.375)
  for (let i = 0; i <= cols; i++) {
    const x = l + (r - l) * i / cols, t = i === 0 || i === cols ? 0.047 : i === cols / 2 ? 0.031 : 0.013
    panel(f, x - t, y, x + t, h, z - 0.122, cream)
  }
  for (let i = 0; i <= rows; i++) {
    const v = y + (h - y) * i / rows, t = i === 0 || i === rows ? 0.04 : i === rows / 2 ? 0.027 : 0.012
    panel(f, l, v - t, r, v + t, z - 0.115, cream)
  }
  f.box(l - 0.075, y - 0.071, z - 0.14, r + 0.075, y, z + 0.093, stone)
}

function lintel({ face, box }, op, z) {
  const [l, , r, h] = op, mid = (l + r) / 2, w = (r - l) / 2
  for (let i = -2; i <= 2; i++) {
    const t = z + (i === 0 ? 0.14 : 0.093)
    const p = (n, y, a) => [mid + n * (w + 0.06 + 0.31 * y) / 2.5, h + 0.42 * y, a]
    const a = i - 0.47, b = i + 0.47
    face([p(a, 0, t), p(b, 0, t), p(b, 1, t), p(a, 1, t)], i % 2 ? stone : cap)
    face([p(a, 0, t), p(b, 0, t), p(b, 0, z), p(a, 0, z)], shadow)
  }
  box(l - 0.04, h - 0.045, z - 0.13, r + 0.04, h + 0.028, z + 0.071, stone)
}

function rail({ box, face }, x, w, d, n) {
  box(x - w, 4.4, -0.01, x + w, 4.62, d, shadow)
  box(x - w, 4.59, d - 0.06, x + w, 4.66, d + 0.04, iron)
  box(x - w, 5.58, d - 0.04, x + w, 5.63, d + 0.03, iron)
  for (const r of [x - w, x + w]) {
    box(r - 0.025, 5.58, 0, r + 0.025, 5.63, d, iron)
    box(r - 0.036, 4.62, d - 0.036, r + 0.036, 5.71, d + 0.036, iron)
    for (let i = 1; i < 5; i++) box(r - 0.01, 4.62, i * d / 5, r + 0.01, 5.6, i * d / 5 + 0.026, iron)
  }
  for (let i = 1; i < n; i++) {
    const a = x - w + 2 * i * w / n
    face([[a - 0.014, 4.63, d], [a + 0.014, 4.63, d], [a + 0.014, 5.6, d], [a - 0.014, 5.6, d]], iron)
  }
}

// Profiles in (height,radius) pairs, turned about the vertical axis.
function turned({ face }, x, z, profile, n = 16) {
  function p([y, r], i) {
    const a = i * 2 * Math.PI / n
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  }
  for (let j = 1; j < profile.length; j++) for (let i = 0; i < n; i++) {
    const a = profile[j - 1], b = profile[j]
    face([p(a, i), p(a, i + 1), p(b, i + 1), p(b, i)], j % 2 ? stone : cap, 0, 0.87 + 0.13 * Math.cos(i * 2 * Math.PI / n))
  }
}

function scroll({ face }, x, y, z, sign, radius) {
  function p(i, t) {
    const a = i * Math.PI / 8, r = radius * (1 - i / 35) + t
    return [x + sign * r * Math.sin(a), y + r * Math.cos(a), z]
  }
  for (let i = 0; i < 27; i++) {
    face([p(i, 0), p(i + 1, 0), p(i + 1, radius * 0.19), p(i, radius * 0.19)], cap)
  }
}

function colonnade(f) {
  const {box} = f
  for (const x of [-3.34, -1.76, 1.77, 3.39]) {
    const z = 0.5
    box(x - 0.42, 4.55, 0, x + 0.42, 4.78, 0.94, shadow)
    turned(f, x, z, [[4.76, 0.41], [4.86, 0.41], [4.9, 0.33], [4.97, 0.39], [5.03, 0.32],
      [9.37, 0.289], [9.43, 0.337], [9.52, 0.31], [9.59, 0.38]])
    box(x - 0.39, 9.59, 0.11, x + 0.39, 9.77, 0.89, shadow)
    for (const sign of [-1, 1]) scroll(f, x + sign * 0.32, 9.58, 0.91, sign, 0.145)
    box(x - 0.455, 9.73, 0.07, x + 0.455, 9.84, 0.96, stone)
  }
  for (const [l, r, d] of [[-7.12, 7.81, 0.4], [-3.98, 3.98, 1.01]]) {
    for (const [y, h, a, c] of [[9.83, 9.92, 0.04, cap], [9.92, 10.07, 0, shadow],
      [10.07, 10.23, 0.06, stone], [10.23, 10.86, -0.04, stone], [10.86, 10.98, 0.04, shadow],
      [10.98, 11.16, 0.1, stone], [11.16, 11.32, 0.22, cap]]) box(l, y, -0.02, r, h, d + a, c)
  }
  for (let i = -39; i <= 39; i++) {
    const x = i * 0.099
    box(x - 0.032, 10.84, 1.024, x + 0.032, 10.96, 1.115, stone)
  }
}

function parapet(f) {
  const { box, face } = f
  for (const [l, r, d] of [[-7.12, 7.85, 0.24], [-3.82, 3.82, 0.53]]) {
    box(l, 13.58, -0.08, r, 13.78, d, shadow)
    box(l - 0.015, 13.78, -0.07, r + 0.015, 13.97, d + 0.18, stone)
    box(l - 0.045, 13.97, -0.07, r + 0.045, 14.06, d + 0.23, cap)
  }
  box(-7.12, 14.51, -0.23, 7.84, 14.89, 0.04, brick)
  box(-7.12, 14.89, -0.24, 7.84, 15.02, 0.18, cap)
  box(-3.75, 14.01, -0.2, 3.75, 15.18, 0.29, brick)
  box(-3.82, 15.17, -0.25, 3.82, 15.34, 0.48, stone)
  box(-1.52, 15.2, -0.18, 1.52, 15.55, 0.46, stone)
  box(-0.37, 15.5, -0.14, 0.37, 15.97, 0.57, shadow)
  for (const sign of [-1, 1]) {
    scroll(f, 0.67 * sign, 15.72, 0.52, sign, 0.187)
    for (let i = 0; i < 12; i++) {
      const p = (k, dy) => [sign * (0.67 + 0.083 * k), 15.77 + dy + 0.15 * Math.cos(k * Math.PI / 12), 0.49]
      face([p(i, 0), p(i + 1, 0), p(i + 1, 0.068), p(i, 0.068)], cap)
    }
  }
  turned(f, 0, 0.19, [[15.9, 0.27], [16.13, 0.37], [16.34, 0.36], [16.42, 0.42], [16.48, 0.37], [16.6, 0.24], [16.65, 0.025]])
  // Relief and garland reduced to a recessed tablet, raised frame and flanking scrolls.
  box(-1.38, 11.45, 0, 1.38, 13.41, 0.23, stone)
  panel(f, -1.23, 11.59, 1.23, 13.27, 0.235, shadow)
  for (const x of [-1.33, 1.33]) box(x - 0.055, 11.44, 0.2, x + 0.055, 13.43, 0.33, cap)
  for (const y of [11.45, 13.35]) box(-1.39, y, 0.19, 1.39, y + 0.08, 0.34, cap)
  box(-0.48, 12.06, 0.225, 0.48, 12.97, 0.36, stone)
  for (const [x, y, w, z] of [[0, 11.78, 1.04, 0.36], [5.74, 8.78, 0.59, 0.16]]) {
    if (x) box(x - 0.83, y - 0.12, 0, x + 0.83, y + 0.72, z - 0.028, stone)
    for (let i = -10; i < 10; i++) {
      const p = (j, t) => [x + j * w / 10, y + j * j * 0.0046 + t, z]
      face([p(i, 0), p(i + 1, 0), p(i + 1, 0.102), p(i, 0.102)], x ? shadow : cap)
    }
    for (const s of [-1, 1]) scroll(f, x + s * w, y + 0.5, z + 0.02, s, 0.085)
  }
}

function entry(f) {
  const { box, face } = f
  const slots = [[-2.8, 1.66, -2.39, 3.23], [2.39, 1.66, 2.8, 3.23]]
  masonry(f, [-3.91, -0.6, 3.91, 4.18], [...slots, [-1.1, -0.25, 1.1, 3.38]], 0.27, stone)
  for (const op of slots) sash(f, op, 0.27, 1, 4)
  for (const x of [-1.29, 1.29]) box(x - 0.19, -0.36, 0.27, x + 0.19, 3.81, 0.44, cap)
  box(-1.45, 3.38, 0.23, 1.45, 3.8, 0.45, stone)
  panel(f, -1.1, -0.3, 1.1, 3.38, 0.074, 0x342723)
  for (const x of [-0.49, 0.49]) {
    box(x - 0.48, -0.3, 0.08, x + 0.48, 2.65, 0.129, 0x51342a)
    panel(f, x - 0.34, 0.32, x + 0.34, 2.39, 0.14, 0x29333e, 9.375)
    box(x - 0.34, 1.08, 0.14, x + 0.34, 1.14, 0.17, iron)
  }
  box(-0.166, 3.01, 0.41, 0.166, 3.39, 0.7, iron)
  panel(f, -0.119, 3.07, 0.119, 3.34, 0.72, 0xffda87, 9.25)
  // Plain pitched fabric canopy. No club emblem or lettering.
  for (const s of [-1, 1]) {
    const x = 1.25 * s
    face([[0, 3.02, 0.36], [x, 2.58, 0.36], [x, 2.58, 1.74], [0, 3.02, 1.74]], 0x84243b)
    face([[0, 3.02, 1.74], [x, 2.58, 1.74], [0, 2.58, 1.74]], 0x78162d)
    box(x - 0.022, -0.49, 1.64, x + 0.022, 2.51, 1.69, 0x9a7a47)
    box(x - 0.02, 2.32, 0.36, x + 0.02, 2.58, 1.75, 0x6a2130)
  }
  box(-1.26, 2.32, 1.7, 1.26, 2.58, 1.76, 0x82172e)
}

function front(f, right) {
  const { box, face } = f
  const openings = []
  for (const x of [-5.74, 5.8]) {
    for (const [y, w, h, n, m] of [[1.48, 0.73, 3.49, 3, 4], [4.61, 0.79, 7.87, 4, 6], [11.32, 0.71, 12.9, 3, 4]]) {
      const op = [x - w, y, x + w, h]
      openings.push(op)
      sash(f, op, 0, n, m)
      lintel(f, op, 0)
    }
    rail(f, x, 1.17, 0.82, 22)
  }
  for (const x of [-2.61, 2.61]) {
    const op = [x - 0.47, 11.36, x + 0.47, 13.16]
    openings.push(op)
    sash(f, op, 0, 2, 4)
    lintel(f, op, 0)
  }
  const centre = [-1.07, 4.57, 1.07, 7.98]
  openings.push(centre, [-3.85, -0.43, 3.85, 4.07])
  masonry(f, [-7.12, -0.6, right, 14.55], openings, 0, brick)
  // Sparse courses confined to observed masonry, skipping every cut-out.
  for (let i = 0; i < 102; i++) {
    const y = 1.06 + i * 0.128
    for (let j = 0; j < 6; j++) {
      const x = -7.1 + ((i * 11 + j * 23) % 91) * 0.156
      if (!openings.some(([l, b, r, h]) => x + 0.28 > l && x < r && y + 0.09 > b && y < h)) {
        panel(f, x, y, x + 0.28, y + 0.089, 0.008, (i + j) % 3 ? 0x995b51 : 0x824b40)
      }
    }
  }
  box(-7.12, 4.12, 0, right, 4.56, 0.29, stone)
  box(-7.12, 4.5, 0.29, right, 4.62, 0.41, cap)
  box(-3.95, 4.06, 0, 3.95, 4.4, 0.57, stone)
  sash(f, centre, 0, 4, 6)
  for (const s of [-1, 1]) {
    const x = s * 1.12
    box(x - 0.06, 4.6, 0, x + 0.06, 8.1, 0.18, stone)
    for (let j = 0; j < 4; j++) {
      const u = s * 1.45, y = 5.05 + j * 0.66
      box(u - 0.34, y, 0, u + 0.34, y + 0.31, 0.067, stone)
    }
  }
  box(-1.18, 7.96, 0, 1.18, 8.17, 0.19, cap)
  const p = (i, r, z) => [r * Math.cos(i * Math.PI / 16), 8.18 + 0.92 * r * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    face([[0, 8.18, 0.026], p(i, 1.02, 0.026), p(i + 1, 1.02, 0.026)], 0x424047, 9.375)
    face([p(i, 1.01, 0.11), p(i + 1, 1.01, 0.11), p(i + 1, 1.15, 0.11), p(i, 1.15, 0.11)], stone)
    if (i % 4 === 0) face([[0, 8.18, 0.064], p(i, 1.02, 0.064), p(i + 0.21, 1.02, 0.064)], cream)
  }
  rail(f, 0, 1.85, 1.11, 35)
  entry(f)
  colonnade(f)
  parapet(f)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const right = envelope(f, spec.ring)
  const local = {
    face(points, ...style) {
      f.face(points.map(([x, y, z]) => [axis + x, y, z]), ...style)
    },
    box(l, y, z, r, h, d, color, kind) {
      f.box(axis + l, y, z, axis + r, h, d, color, kind)
    },
  }
  front(local, right)
}
