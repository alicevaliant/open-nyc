import { roundel } from '../../kit/roundels.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const plaster = 0xe2ded4, joint = 0xb8b2aa, cream = 0xe6d7b9, base = 0x897571
const zinc = 0xaca7a0, lintel = 0x948078, shadow = 0x484548, jamb = 0xc8baab
const ivory = 0xeee8d8, frame = 0x685d4d, steel = 0x393635, roof = 0x827c74

// The notch on the left falls at the change of roof. Continue the short return
// across to the other side to split the single polygon into the two volumes.
function shell({ face, box, length: w }, ring) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1], k = w / (u * u + v * v)
  const [left, right, end, back, inset, turn] = ring.map(([x, z]) => [
    k * (u * (x - a[0]) + v * (z - a[1])),
    k * (v * (x - a[0]) - u * (z - a[1])),
  ])
  const split = [w + (end[0] - w) * inset[1] / end[1], inset[1]]
  function mass(points, height, openFront, omitBack = false) {
    const top = points.map(([x, d]) => [x, height(x, d), -d])
    const foot = points.map(([x, d]) => [x, -0.72, -d])
    face(top, roof, 5)
    for (let i = +openFront; i < points.length; i++) {
      if (omitBack && i === 2) continue
      const j = (i + 1) % points.length
      face([foot[i], foot[j], top[j], top[i]], 0xac9080)
    }
  }
  const high = (x, d) => 9.045 - 0.011 * x - 0.063 * d
  mass([left, right, split, turn], high, true, true)
  // The narrow triangle between split–turn and split–inset is part of the front roof.
  face([turn, split, inset].map(([x, d]) => [x, high(x, d), -d]), roof, 5)
  face([turn, inset, inset, turn].map(([x, d], i) => [x, i < 2 ? -0.72 : high(x, d), -d]), 0xac9080)
  const low = (x) => 6.9 + 0.025 * (x - 9)
  face([inset, split, split, inset].map(([x, d], i) => [x, i < 2 ? low(x) : high(x, d), -d]), 0xac9080)
  mass([inset, split, end, back], low, false)
  box(3.3, 6.71, -21.7, 5.6, 9.53, -18.8, zinc, 5)
  box(0.02, 8.8, -0.31, w - 0.02, 10.26, -0.09, plaster)
  box(0, 10.25, -0.38, w, 10.33, 0.085, 0x756e65)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box, length: w } = f
  shell(f, spec.ring)
  const panel = (a, b, y, h, d, tone, kind = 0) =>
    face([[a, y, d], [b, y, d], [b, h, d], [a, h, d]], tone, kind)
  const openings = []
  function cut(a, b, y, h, d, trim) {
    openings.push([a, b, y, h])
    for (const x of [a, b]) face([[x, y, 0], [x, h, 0], [x, h, -d], [x, y, -d]], trim, 0, 0.84)
    face([[a, h, 0], [b, h, 0], [b, h, -d], [a, h, -d]], trim, 0, 0.72)
    face([[a, y, 0], [b, y, 0], [b, y, -d], [a, y, -d]], zinc)
  }
  function sash(a, b, y, h, mid, tone) {
    cut(a, b, y, h, 0.19, ivory)
    panel(a, b, y, h, -0.19, shadow)
    panel(a + 0.06, b - 0.06, y + 0.06, h - 0.08, -0.162, tone, 9.375)
    box(a, mid, -0.17, b, mid + 0.052, -0.065, zinc)
    box(a - 0.028, y - 0.065, -0.19, b + 0.028, y, 0.06, ivory)
    for (const x of [a, b - 0.04]) box(x, y, -0.19, x + 0.04, h - 0.04, -0.1, zinc)
    box(a, h - 0.072, -0.18, b, h, -0.029, jamb)
  }
  const upper = 0x505355, lower = 0x687077
  sash(0.77, 1.6, 6.8, 8.82, 7.72, upper)
  sash(2.64, 3.45, 6.76, 8.8, 7.68, upper)
  sash(0.72, 1.78, 3.84, 5.82, 4.68, lower)
  sash(2.54, 3.55, 3.84, 5.8, 4.68, lower)
  sash(12.25, 13.15, 3.83, 5.71, 4.66, lower)
  sash(14, 14.88, 3.83, 5.7, 4.65, lower)
  for (const [a, b] of [[4.53, 5.17], [6.37, 7.04], [8.78, 9.44], [10.57, 11.2]])
    sash(a, b, 5.43, 6.4, 5.86, upper)
  box(10.62, 5.39, -0.13, 11.17, 5.7, 0.29, zinc)
  for (let i = 0; i < 5; i++) panel(10.68, 11.07, 5.43 + i * 0.045, 5.45 + i * 0.045, 0.298, shadow)
  for (const [a, b, y] of [[6.32, 7.12, 7.77], [8.74, 9.48, 7.71]]) {
    cut(a, b, y, y + 0.75, 0.12, ivory)
    panel(a, b, y, y + 0.75, -0.12, shadow)
    for (let i = 0; i < 8; i++) {
      const t = y + i * 0.09
      face([[a, t, 0.037], [b, t, 0.037], [b, t + 0.047, -0.042], [a, t + 0.047, -0.042]], ivory)
    }
    for (const x of [a, b - 0.04]) box(x, y - 0.03, -0.06, x + 0.04, y + 0.77, 0.05, ivory)
    for (const t of [y, y + 0.75]) box(a, t - 0.028, -0.04, b, t + 0.015, 0.045, ivory)
  }

  // Two side recesses flank the central glazed bank. Frames only; no poster content.
  function side(a, b, h, depth) {
    cut(a, b, 0, h, depth, cream)
    panel(a, b, 0, h, -depth, jamb)
    panel(a + 0.06, b - 0.06, 0, 2.15, 0.028 - depth, shadow)
    const half = (b - a - 0.22) / 2
    for (const x of [a + 0.11, a + 0.11 + half]) {
      panel(x + 0.02, x + half - 0.02, 0.02, 2.07, 0.045 - depth, 0x49494b)
      box(x + 0.15, 1.04, 0.04 - depth, x + half - 0.15, 1.98, 0.092 - depth, zinc)
      panel(x + 0.19, x + half - 0.19, 1.08, 1.94, 0.1 - depth, 0x928f87)
    }
  }
  side(0.26, 2.72, 2.83, 0.9)
  side(13.02, 14.96, 2.93, 0.46)
  cut(4.61, 11.44, 0, 3.09, 0.67, cream)
  panel(4.61, 11.44, 0, 3.09, -0.67, jamb)

  // The narrow first pane has no waist rail. The pale case to its left sits
  // inside the same recess, not flush on the outer wall like the other two.
  panel(4.98, 5.94, 0.4, 1.91, -0.625, 0xa7aaa4, 9.375)
  sashFrame(f, 4.94, 0.36, 5.98, 1.95, {
    stiles: [0.05, -0.67, -0.58, frame],
    rails: [0.05, -0.67, -0.58, frame], at: [0.36, 1.9], inset: 0.05,
  })
  const bronze = 0x9d8c71
  panel(6, 11.44, 0, 3.08, -0.65, steel)
  panel(6.04, 6.64, 0.13, 2.15, -0.625, 0x293337, 9.375)
  for (let i = 0; i < 5; i++) {
    const x = 6.64 + 0.95 * i
    panel(x, x + 0.95, 0.13, 2.15, -0.625, 0x293337, 9.375)
    sashFrame(f, x + 0.01, 0.13, x + 0.94, 2.15, {
      stiles: [0.035, -0.65, -0.54, bronze],
      rails: [0.045, -0.625, -0.52, bronze], at: [1.05], inset: 0.035,
    })
    box(x + 0.04, 0.8, -0.61, x + 0.15, 1.08, -0.47, 0xb5a683)
  }
  // Only the two stronger intermediate divisions continue through the head.
  panel(6.04, 11.39, 2.24, 2.99, -0.625, 0x374245, 9.375)
  for (const x of [6.64, 9.49]) box(x - 0.04, 2.24, -0.65, x + 0.04, 2.99, -0.52, bronze)
  sashFrame(f, 6, 0.03, 11.44, 3.08, {
    stiles: [0.05, -0.65, -0.51, bronze],
    rails: [0.09, -0.65, -0.51, bronze], at: [0.04, 2.15, 2.99], inset: 0.05,
  })
  for (const [l, r] of [[3.37, 4.53], [11.59, 12.69]]) {
    box(l, 0.6, 0, r, 2.27, 0.105, frame)
    panel(l + 0.046, r - 0.046, 0.66, 2.22, 0.12, 0x99a5a6, 9.375)
    box(l - 0.01, 2.26, 0, r + 0.01, 2.3, 0.16, zinc)
  }
  const courses = [0, 0.31, 3.13, 3.82, 4.48, 5.13, 5.77, 6.41, 7.05, 7.7, 8.36, 9.03, 9.67]
  const heights = [...new Set([-0.72, ...courses, ...courses.slice(4).map(y => y + 0.017),
    ...openings.flatMap(([, , y, top]) => [y, top]), 10.26])].sort((a, b) => a - b)
  openings.sort(([a], [b]) => a - b)
  for (let i = 1; i < heights.length; i++) {
    const y = heights[i - 1], top = heights[i]
    const tone = y < 0.31 ? base : y < 3.13 ? cream : y < 3.82 ? lintel : courses.includes(y) && y > 4 ? joint : plaster
    let from = 0
    for (const [a, b, low, high] of openings) {
      if (y < low || top > high) continue
      if (a > from) panel(from, a, y, top, 0, tone)
      from = b
    }
    if (from < w) panel(from, w, y, top, 0, tone)
  }

  // Low roof behind a taller rim. Preserve the cantilever and fascia without lettering.
  box(4.16, 3.04, -0.16, 11.46, 3.68, 3, steel)
  box(4.14, 2.98, 2.91, 11.48, 4.23, 3.07, zinc)
  panel(4.23, 11.39, 3.05, 3.81, 3.081, 0xb68a31)
  panel(4.23, 11.39, 3.84, 4.17, 3.081, 0x3c4043)
  for (const x of [4.14, 11.36]) {
    box(x, 2.98, 0, x + 0.12, 4.23, 2.92, zinc)
    const edge = x < 5 ? x - 0.015 : x + 0.135
    for (const y of [3.1, 3.87]) {
      const h = y < 3.2 ? 3.74 : 4.16
      face([[edge, y, 0.08], [edge, y, 2.85], [edge, h, 2.85], [edge, h, 0.08]], y < 3.2 ? ivory : steel)
    }
  }
  // Turn the roundel downwards: a shallow opal bowl in a dark flared collar.
  const soffit = { face: (points, ...args) => face(points.map(([x, z, y]) => [x, y, z]), ...args) }
  for (const x of [4.87, 7.39]) {
    roundel(soffit, { x, y: 1.875, segments: 10 }, ({ disc, band }) => {
      disc(0.07, 2.65, 0xffe5b3, 9)
      band(0.07, 2.65, 0.13, 2.7, 0xffe5b3, 9)
      band(0.13, 2.7, 0.15, 2.78, 0xe8c98c, 9)
      band(0.15, 2.78, 0.18, 2.78, steel)
      band(0.18, 2.78, 0.18, 2.84, steel)
      band(0.18, 2.84, 0.11, 2.88, steel)
      band(0.11, 2.88, 0.11, 3.04, steel)
    })
  }
}
