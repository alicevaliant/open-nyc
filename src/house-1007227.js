import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const iron = 0xd6cbb9, light = 0xf1e7d6, shade = 0x95887c, sash = 0x473d37
const metal = 0x484b50, rail = 0x989da0

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// One recessed sash, with a round return and projecting keystone.
function round(f, x, r, sill, top) {
  const spring = top - r - 0.24, l = x - r, right = x + r
  rect(f, l, sill, right, top, -0.22, 0x605955, 9.375)
  rect(f, x - 0.035, sill, x + 0.035, spring, -0.16, sash)
  for (const y of [spring, (spring + sill) / 2]) rect(f, l, y - 0.04, right, y + 0.04, -0.15, sash)
  for (const u of [l, right])
    f.face([[u, sill, 0], [u, spring, 0], [u, spring, -0.22], [u, sill, -0.22]], shade)
  const arc = (i, d, z) => [x + (r + d) * Math.cos(i * Math.PI / 8), spring + (r + d) * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 8; i++) {
    const a = arc(i, 0, 0), b = arc(i + 1, 0, 0)
    f.face([a, b, [b[0], top, 0], [a[0], top, 0]], iron)
    f.face([a, b, arc(i + 1, 0, -0.22), arc(i, 0, -0.22)], shade)
    f.face([arc(i, 0, 0.07), arc(i, 0.12, 0.07), arc(i + 1, 0.12, 0.07), arc(i + 1, 0, 0.07)], light)
  }
  f.face([[x - 0.07, top - 0.33, 0.11], [x + 0.07, top - 0.33, 0.11],
    [x + 0.13, top - 0.06, 0.11], [x - 0.13, top - 0.06, 0.11]], shade)
}

function shaft(f, x, w, lo, hi) {
  const { face } = f
  const p = [[x - w, 0], [x - w * 0.52, 0.16], [x + w * 0.52, 0.16], [x + w, 0]]
  for (let i = 0; i < 3; i++) {
    const [a, b] = p[i], [c, d] = p[i + 1]
    face([[a, lo, b], [c, lo, d], [c, hi, d], [a, hi, b]], [shade, light, iron][i])
  }
  rect(f, x - w - 0.075, hi - 0.08, x + w + 0.075, hi + 0.05, 0.2, light)
  rect(f, x - w - 0.05, lo, x + w + 0.05, lo + 0.105, 0.19, light)
}

function arcade(f, courses, broadway) {
  const { box, length: w } = f, n = broadway ? 9 : 14
  const start = broadway ? 0.51 : 0.12, pitch = (w - start - (broadway ? 0.05 : 0.85)) / n
  const r = 0.354 * pitch
  for (let i = 1; i < courses.length; i++) {
    const y = courses[i - 1], sill = y + 1.1, top = courses[i]
    box(0, y, -0.32, w, y + 0.43, 0.29, shade)
    box(-0.14, y + 0.35, -0.14, w + 0.14, y + 0.54, 0.42, light)
    rect(f, 0, y + 0.54, w, sill, 0, shade)
    box(0, sill - 0.15, -0.28, w, sill, 0.19, iron)
    let last = 0
    for (let j = 0; j < n; j++) {
      const x = start + (j + 0.5) * pitch
      rect(f, last, sill, x - r, top, 0, iron)
      last = x + r
      round(f, x, r, sill, top)
      for (let k = -2; k <= 2; k++)
        rect(f, x + k * 0.29 - 0.06, y + 0.54, x + k * 0.29 + 0.06, sill - 0.15, 0.06, light)
    }
    rect(f, last, sill, w, top, 0, iron)
    for (let j = 0; j <= n; j++) {
      const x = start + j * pitch, half = j === 0 || j === n ? 0.17 : 0.25
      shaft(f, Math.max(half, Math.min(w - half, x)), half, sill, top)
      rect(f, Math.max(0, x - half), y + 0.54, Math.min(w, x + half), sill, 0.1, iron)
      rect(f, x - 0.33, top - r - 0.34, x + 0.33, top - r - 0.19, 0.2, light)
    }
  }
  // A shorter rank of freestanding columns in front of the ground-floor infill.
  const bays = broadway ? 5 : 7, step = w / bays
  for (let j = 0; j < bays; j++) {
    const l = j * step, x = l + step / 2, door = broadway && j === 2
    const glass = broadway ? j >= 2 : j < 2
    rect(f, l, -0.44, l + step, courses[0], -0.3, glass ? 0x837364 : 0xc1b9aa, glass ? 9.25 : 0)
    if (glass) {
      for (const p of door ? [x - 1.34, x, x + 1.34] : [x])
        rect(f, p - 0.06, 0, p + 0.06, 4.1, -0.23, sash)
      box(l, 3.03, -0.31, l + step, 3.17, -0.2, sash)
      if (door) for (const p of [x - 0.17, x + 0.17]) box(p, 0.84, -0.31, p + 0.05, 1.51, -0.13, light)
    } else {
      for (let k = 1; k < 4; k++) rect(f, l + k * step / 4, 0, l + k * step / 4 + 0.06, 4.1, -0.22, shade)
    }
    box(l, -0.42, -0.31, l + step, door ? 0.05 : 0.39, -0.085, shade)
  }
  for (let j = 0; j <= bays; j++) {
    const x = 0.24 + (w - 0.48) * j / bays
    box(x - 0.24, -0.45, -0.36, x + 0.24, courses[0], 0, iron)
    shaft(f, x, 0.236, 0.28, courses[0] - 0.16)
    box(x - 0.31, 3.78, -0.21, x + 0.31, 4.05, 0.23, light)
  }
  box(0, courses[4], -0.37, w, 24.26, 0, metal)
  for (const [y, h, z, color] of [[21.55, 21.78, 0.3, light], [22, 22.14, 0.17, shade],
    [22.94, 23.09, 0.34, shade], [23.72, 24.12, 0.84, metal], [24.12, 24.3, 0.91, light]])
    box(-z * 0.55, y, -0.03, w + z * 0.55, h, z, color)
  for (let i = 0; i < n * 3; i++) {
    const x = w * (i + 0.5) / (n * 3)
    box(x - 0.095, 23.39, -0.04, x + 0.095, 23.74, 0.62, shade)
  }
}

function escape(f, courses) {
  const { box, face } = f
  for (const y of courses.slice(0, 4)) {
    box(2.5, y + 0.29, 0.07, 10.4, y + 0.46, 1.55, metal)
    for (const h of [0.51, 1.48]) box(2.5, y + h, 1.47, 10.4, y + h + 0.06, 1.57, rail)
    for (let j = 0; j <= 16; j++) {
      const a = 2.5 + 7.9 * j / 16
      rect(f, a, y + 0.46, a + 0.044, y + 1.5, 1.53, rail)
      if (j < 16) {
        const b = a + 7.9 / 16, p = j % 2 ? 0.52 : 1.48, q = 2 - p
        face([[a, y + p, 1.54], [b, y + q, 1.54], [b, y + q + 0.08, 1.54], [a, y + p + 0.08, 1.54]], rail)
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    const y = courses[j] + 0.43, h = courses[j + 1] + 0.43
    face([[3.1, y, 0.5], [7.6, h, 0.5], [7.6, h, 1.46], [3.1, y, 1.46]], metal)
    for (const b of [0, 0.96])
      face([[3.1, y + b, 1.48], [7.6, h + b, 1.48], [7.6, h + b + 0.1, 1.48], [3.1, y + b + 0.1, 1.48]], rail)
  }
  for (const x of [8.7, 9.4]) box(x, 3.31, 1.57, x + 0.07, 19.02, 1.64, rail)
  for (let j = 0; j < 48; j++) rect(f, 8.7, 3.4 + j * 0.33, 9.46, 3.45 + j * 0.33, 1.61, rail)
}

function clock({ box, face }) {
  box(9.88, 8.28, 0, 10.08, 8.45, 1.16, sash)
  const point = (i, r, x) => [x, 7.67 + r * Math.cos(i * Math.PI / 12), 1.05 + r * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    face([point(i, 0.7, 9.85), point(i + 1, 0.7, 9.85), point(i + 1, 0.7, 10.11), point(i, 0.7, 10.11)], sash)
    for (const x of [9.85, 10.11]) {
      face([point(i, 0, x), point(i, 0.7, x), point(i + 1, 0.7, x)], light)
      if (!(i % 2)) face([point(i - 0.3, 0.67, x), point(i + 0.3, 0.67, x), point(i, 0.53, x)], metal)
    }
  }
  for (const i of [4, 20]) face([point(0, 0.06, 10.13), point(12, 0.06, 10.13), point(i, 0.51, 10.13)], metal)
}

function roof(f, ring, { roof: [base, fall], tank: [x, d, cap] }) {
  const { face, box } = f, [a, b] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const plan = ring.map(([u, v]) => {
    const dx = (u - a[0]) * TILE / 4096, dz = (v - a[1]) * TILE / 4096
    return [dx * Math.cos(angle) + dz * Math.sin(angle), dz * Math.cos(angle) - dx * Math.sin(angle)]
  })
  const pts = plan.map(([u, z]) => [u, base - z * fall, z]), ix = earcut(plan.flat())
  for (let i = 0; i < ix.length; i += 3) face(ix.slice(i, i + 3).map(j => pts[j]), 0x807976, 5)
  for (let i = 2; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length]
    face([[p[0], -0.45, p[2]], [q[0], -0.45, q[2]], q, p], 0xa77f6f)
  }
  box(1.4, 23.6, -4.9, 3.8, 25.54, -1.8, shade)
  box(2.1, 22.2, -23.9, 5.6, 24.78, -21.1, shade)
  for (const a of [-1.34, 1.34]) for (const b of [-1.34, 1.34])
    box(x + a - 0.12, 21.8, -d + b - 0.12, x + a + 0.12, 27.42, -d + b + 0.12, metal)
  box(x - 1.92, 27.3, -d - 1.92, x + 1.92, 27.55, -d + 1.92, metal)
  const p = (i, y, r = 2.04) => [x + r * Math.cos(i * Math.PI / 10), y, -d + r * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    face([p(i, 27.5), p(i + 1, 27.5), p(i + 1, 34.3), p(i, 34.3)], i % 2 ? 0x8e7966 : 0x847260)
    face([p(i, 34.3, 2.18), p(i + 1, 34.3, 2.18), [x, cap, -d]], metal)
    for (const h of [27.8, 29.4, 31, 32.6, 34.2])
      face([p(i, h, 2.07), p(i + 1, h, 2.07), p(i + 1, h + 0.1, 2.07), p(i, h + 0.1, 2.07)], metal)
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b, c] = ring, broadway = rowFrame(batch, a, b, -0.68), broome = rowFrame(batch, b, c, -0.68)
  roof(broadway, ring, fit)
  arcade(broadway, fit.courses, true)
  arcade(broome, fit.courses, false)
  clock(broadway)
  escape(broome, fit.courses)
}
