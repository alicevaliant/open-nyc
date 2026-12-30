import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const buff = 0xc4aa87, marble = 0xe8decb, edge = 0xd6cbb8, joint = 0x837361
const shade = 0x54493f, iron = 0x302f30, glass = 0x33404a
const grade = -0.68, base = 3.22

function elevation({ length, face, box }, park) {
  const centers = park ? Array.from({ length: 11 }, (_, i) => 31.34 + (i - 5) * 5.38)
    : [5.44, 10.94, 16.45, 22.04, 27.52]
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)

  // Stone voussoirs on the face. Where there is a void, return the soffit
  // and fill the spandrels to the horizontal row above the arch.
  function arch(x, spring, radius, thick, depth, head) {
    const point = (i, r, z) => {
      const a = i * Math.PI / 18
      return [x + r * Math.cos(a), spring + r * Math.sin(a), z]
    }
    const front = head ? 0.17 : 0.12
    for (let i = 0; i < 18; i++) {
      const a = point(i, radius, 0), b = point(i + 1, radius, 0)
      if (head) {
        face([a, b, [b[0], head, 0], [a[0], head, 0]], spring < 8 ? edge : buff)
        face([point(i, radius, front), point(i + 1, radius, front),
          point(i + 1, radius, depth), point(i, radius, depth)], shade)
      }
      const r = radius + thick
      face([point(i, radius, front), point(i, r, front), point(i + 1, r, front),
        point(i + 1, radius, front)], i % 2 ? marble : edge)
      face([point(i, radius, front + 0.01), point(i, r, front + 0.01),
        point(i + 0.06, r, front + 0.01), point(i + 0.06, radius, front + 0.01)], joint)
      face([point(i, r, front), point(i + 1, r, front), point(i + 1, r, 0), point(i, r, 0)], joint)
      if (!head) face([point(i, radius, front), point(i + 1, radius, front),
        point(i + 1, radius, 0), point(i, radius, 0)], shade)
    }
  }

  function reveal(l, y, r, h, d, color) {
    const ring = [[l, y], [r, y], [r, h], [l, h]]
    for (let j = 0; j < 4; j++) {
      const a = ring[j], b = ring[(j + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, d], [...a, d]], j === 0 ? edge : shade)
    }
    panel(l, y, r, h, d, color, 9.375)
  }
  function window(x, small) {
    const y = small ? 19.06 : 9.88, h = small ? 22.3 : 14.94
    const l = x - (small ? 0.69 : 0.95), r = 2 * x - l
    reveal(l, y, r, h, -0.28, glass)
    for (const t of [l, r - 0.09]) panel(t, y, t + 0.09, h, -0.21, iron)
    for (const t of small ? [20.48] : [10.44, 13.32, 13.57]) panel(l, t, r, t + 0.105, -0.2, iron)
    for (const t of [l - 0.38, r]) {
      box(t, y, -0.06, t + 0.38, h, 0.16, edge)
      if (!small) for (let j = 1; j < 8; j++) panel(t, y + 0.62 * j, t + 0.38, y + 0.62 * j + 0.04, 0.17, joint)
    }
    if (!small) {
      panel(x - 0.07, y, x + 0.07, h, -0.19, iron)
      for (let i = 0; i < 7; i++) {
        const a = (i - 3.5) / 3.5, b = (i - 2.56) / 3.5
        face([[x + a * 1.34, h, 0.12], [x + b * 1.34, h, 0.12],
          [x + b * 1.61, 16.22, 0.12], [x + a * 1.61, 16.22, 0.12]], marble)
      }
      box(x - 1.72, 16.22, -0.03, x + 1.72, 16.44, 0.4, marble)
    } else box(l - 0.45, h, -0.03, r + 0.45, h + 0.27, 0.24, marble)
    box(l - 0.46, y - 0.2, -0.04, r + 0.46, y, 0.31, marble)
  }
  function bay(x, l, r, i) {
    const loggia = park && i >= 4 && i <= 6
    const opening = park || i === 0 || i === 4
    const w = opening ? 1.74 : 0.72
    panel(l, base, x - w, 8.9, 0, edge)
    panel(x + w, base, r, 8.9, 0, edge)
    const spring = opening ? 5.03 : 5.87
    for (const a of [x - w, x + w]) face([[a, base, 0], [a, spring, 0], [a, spring, -0.22], [a, base, -0.22]], joint)
    panel(x - w, base, x + w, spring + (opening ? w : 0), -0.22, glass, 9.375)
    panel(x - w, base, x + w, base + 0.14, -0.15, iron)
    face([[x - w, base, -0.22], [x + w, base, -0.22], [x + w, base, 0], [x - w, base, 0]], joint)
    if (opening) {
      arch(x, spring, w, 0.78, -0.22, 8.9)
      panel(x - w, 4.6, x + w, 4.74, -0.16, iron)
      panel(x - 0.05, base, x + 0.05, spring + w, -0.15, iron)
    } else panel(x - w, spring, x + w, 8.9, 0, edge)
    for (let y = base + 0.38; y < 8.89; y += 0.59) {
      const gap = y < spring ? w : opening && y < spring + w ? Math.sqrt(w ** 2 - (y - spring) ** 2) : 0
      panel(l, y, x - gap, y + 0.051, 0.018, joint)
      panel(x + gap, y, r, y + 0.051, 0.018, joint)
    }
    if (loggia) {
      const rad = 2.16
      panel(l, 8.9, x - rad, 24.1, 0, buff)
      panel(x + rad, 8.9, r, 24.1, 0, buff)
      arch(x, 18.8, rad, 0.51, -2.25, 24.1)
      panel(x - rad, 8.9, x + rad, 21.05, -2.25, 0x473b32)
      panel(x - 1.19, 9.8, x + 1.19, 15.2, -2.18, edge)
      panel(x - 1.02, 9.8, x + 1.02, 14.87, -2.11, 0x23252a, 9.375)
      face([[x - rad, 9.6, 0], [x - rad, 9.6, -2.25], [x + rad, 9.6, -2.25], [x + rad, 9.6, 0]], edge)
      for (const a of [x - rad, x + rad]) face([[a, 8.9, 0], [a, 18.8, 0], [a, 18.8, -2.25], [a, 8.9, -2.25]], joint)
      box(x - rad, 9.57, -0.22, x + rad, 10.17, 0.06, 0x38332f)
      for (let j = -5; j <= 5; j++) panel(x + j * 0.37, 10.17, x + j * 0.37 + 0.055, 10.62, 0.035, iron)
      panel(x - rad, 10.6, x + rad, 10.68, 0.04, iron)
    } else {
      let last = 8.9
      for (const [y, h, half] of [[9.88, 14.94, 0.95], [19.06, 22.3, 0.69]]) {
        panel(l, last, r, y, 0, buff)
        panel(l, y, x - half, h, 0, buff)
        panel(x + half, y, r, h, 0, buff)
        window(x, y > 18)
        last = h
      }
      panel(l, last, r, 24.1, 0, buff)
    }
    panel(l, 24.1, r, 37.6, 0, buff)
    arch(x, 29.76, 1.78, 0.55, 0, 0)
    for (const a of [x - 2.33, x + 1.78]) {
      box(a, 24.2, -0.02, a + 0.55, 29.76, 0.12, marble)
      for (let j = 1; j <= 10; j++) panel(a, 24.2 + j * 0.51, a + 0.55, 24.24 + j * 0.51, 0.13, joint)
    }
    if (park && i >= 3 && i <= 7) {
      panel(x - 0.28, 25.16, x + 0.28, 27.06, 0.04, iron)
      box(x - 0.38, 25.09, 0, x + 0.38, 25.18, 0.18, marble)
    }
    panel(x - 0.86, 34.03, x + 0.86, 35.55, 0.06, glass, 9.375)
    panel(x - 0.86, 34.69, x + 0.86, 34.8, 0.09, iron)
    box(x - 0.97, 35.55, -0.02, x + 0.97, 35.7, 0.2, edge)
  }
  for (const [i, x] of centers.entries()) bay(x, i ? (x + centers[i - 1]) / 2 : 0,
    i + 1 < centers.length ? (x + centers[i + 1]) / 2 : length, i)
  // A framed transition above the existing map wall, without replacing
  // that wall's ground-level bay positions or adding tenant details.
  box(0, base - 0.15, -0.03, length, base + 0.07, 0.25, edge)
  box(0, base + 0.07, -0.03, length, base + 0.16, 0.3, marble)
  for (const x of [0, length - 1.3]) {
    box(x, 9.1, -0.04, x + 1.3, 33.54, 0.15, marble)
    for (let y = 9.35; y < 33.35; y += 0.56) panel(x, y, x + 1.3, y + 0.06, 0.17, joint)
  }
  for (const [y, h, d, color] of [[8.76, 9, 0.24, joint], [9, 9.49, 0.32, marble], [9.49, 9.61, 0.44, edge],
    [23.77, 24.03, 0.3, joint], [24.03, 24.29, 0.45, marble], [33.35, 33.58, 0.35, edge],
    [35.72, 36.04, 0.48, joint], [36.04, 36.47, 0.69, marble], [36.47, 36.74, 0.86, edge],
    [36.74, 38.56, 0.16, joint], [38.46, 38.68, 0.43, marble]]) {
    box(park ? -d : 0, y, -0.15, park ? length : length + d, h, d, color)
  }
  for (let x = 0.11; x < length - 0.22; x += 0.52) {
    panel(x - 0.04, 36.74, x + 0.26, 38.46, 0.22, edge)
    panel(x - 0.09, 37.01, x + 0.31, 37.85, 0.24, marble)
  }
  if (!park) return
  for (let i = 0; i < 4; i++) {
    const x = centers[5] + (i - 1.5) * 5.38
    for (let j = 0; j < 10; j++) {
      const p = (n, y, r) => [x + Math.cos(Math.PI * n / 5) * r, y, Math.sin(Math.PI * n / 5) * r]
      face([p(j, 10, 0.6), p(j + 1, 10, 0.6), p(j + 1, 18.22, 0.53), p(j, 18.22, 0.53)], marble)
    }
    for (const y of [9.6, 18.2, 18.62]) box(x - 0.69, y, -0.54, x + 0.69, y + 0.32, 0.68, marble)
  }
  const x = centers[5]
  for (const [s, d, color] of [[1, 0.48, marble], [0.76, 0.55, joint], [0.6, 0.6, edge]]) {
    face([[x - s, 24.69, d], [x + s, 24.69, d], [x + 0.68 * s, 22.62, d], [x - 0.68 * s, 22.62, d]], color)
    face([[x - 0.68 * s, 22.62, d], [x + 0.68 * s, 22.62, d], [x, 21.96, d]], color)
  }
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096
  const top = ring.map(([x, z]) => batch.vertex(x * unit, fit.roof, z * unit, 0x988d7e, 1, 5))
  batch.quad(...top)
  // Preserve map floor pitch, plan and orientation on the lower band and
  // both unobserved walls. The four elevated map parts still start at y=38.
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length], frame = rowFrame(batch, a, b, grade)
    const fitted = i === 0 || i === 3
    const plan = wallPlan(frame.length, fit.roof, 1, 8, 5, 1918, undefined, 'other')
    const h = fitted ? base + grade : fit.roof
    const sun = ((b[1] - a[1]) * 0.86 + (b[0] - a[0]) * 0.51) * unit / frame.length
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const v = ([x, z], y, t) => batch.vertex(x * unit, y, z * unit, fitted ? 0xf1e6d6 : 0xccb99e,
      4 + light * (0.75 + 0.25 * (y + 2) / 40), plan.code, t)
    batch.quad(v(b, -2, plan.left), v(a, -2, plan.left + plan.bays),
      v(a, h, plan.left + plan.bays), v(b, h, plan.left))
    if (fitted) elevation(frame, i === 0)
  }
}
