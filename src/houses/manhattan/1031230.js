import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const stone = 0xdad0c5, bright = 0xeee5d8, ash = 0xb8a99c, shadow = 0x7e706a
const iron = 0x292831, bronze = 0x64534a, pane = 0x45424a

// Leave the first two metres open for the springing, soffits and deep screens.
function mass({ length, face, box }, ring, fit) {
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / length, v = (b[1] - a[1]) * scale / length
  const [, , c, d, e, f, g, h, i, j] = ring.map(([x, z]) => {
    const X = (x - a[0]) * scale, Z = (z - a[1]) * scale
    return [X * u + Z * v, Z * u - X * v]
  })
  function volume(points, low, high) {
    const at = ([x, z], y) => [x, y, z]
    const cap = earcut(points.flat())
    for (let k = 0; k < cap.length; k += 3) {
      face(cap.slice(k, k + 3).map(n => at(points[n], high)), 0x908985, 5)
    }
    points.forEach((p, k) => {
      const q = points[(k + 1) % points.length]
      face([at(p, low), at(q, low), at(q, high), at(p, high)], ash, 0, 0.93)
    })
  }
  const { hall, west, terrace, tower } = fit
  const join = [41.4, -26.9], corner = [48.97, -26.9], end = [41.4, -30.4]
  volume([[0, -2], [length, -2], [length, c[1]], c, d, e, f, corner, join, [33, -26.9], i, j], -1.4, terrace)
  volume([join, corner, g, end], -1.4, 10.98)
  volume([[33, -26.9], join, end, h], -1.4, 33.56)
  volume([[0.1, -6.8], [5.5, -6.8], [5.5, -25.85], j], terrace, west)
  volume([[5.5, -6.8], [41.4, -6.8], [41.4, -25.5], [5.5, -25.85]], terrace, hall)
  volume([[41.4, -12.7], f, [48.9, -20], [41.4, -20]], terrace, tower)
  volume([[41.4, -20], [48.9, -20], corner, join], terrace, 28.3)
  // Low shoulders step back before the higher, shallow gable over the three lights.
  for (const [l, r] of [[0, 9.2], [33.5, length]]) {
    box(l, 19.4, -2.01, r, terrace, -1.5, ash)
    box(l, terrace, -2.05, r, 24.4, -1.5, stone)
  }
  box(9.2, 19.4, -2.01, 33.5, terrace, 0, stone)
  for (const z of [-0.55, 0]) {
    face([[9.2, terrace, z], [33.5, terrace, z], [33.5, 24.5, z], [9.2, 24.5, z]], stone)
    face([[9.2, 24.5, z], [33.5, 24.5, z], [21.35, 28.1, z]], stone)
  }
  for (const x of [9.2, 33.5]) {
    face([[x, 24.5, 0], [x, 24.5, -0.55], [21.35, 28.1, -0.55], [21.35, 28.1, 0]], bright)
    face([[x, terrace, 0], [x, terrace, -0.55], [x, 24.5, -0.55], [x, 24.5, 0]], ash)
  }
}

function opening({ face, box }, x, entry, spring, radius) {
  const base = entry ? 0.51 : 2.15, z = entry ? -1.12 : -1.53
  const left = x - radius, right = x + radius
  function arc(i, r, out) {
    const a = i * Math.PI / 24
    return [x + Math.cos(a) * r, spring + Math.sin(a) * r, out]
  }
  box(left, -1.4, -2, right, base, 0, ash)
  box(left, base, -2, right, spring, z, entry ? iron : pane, entry ? 0 : 9.25)
  for (let i = 0; i < 24; i++) {
    const band = (r, out, R, d, color) => face([
      arc(i, r, out), arc(i + 1, r, out), arc(i + 1, R, d), arc(i, R, d),
    ], color)
    const p = arc(i, radius, 0), q = arc(i + 1, radius, 0), head = entry ? 7.65 : 14.7
    face([p, q, [q[0], head, 0], [p[0], head, 0]], stone)
    face([[x, spring, z], arc(i, radius, z), arc(i + 1, radius, z)], entry ? iron : pane)
    band(radius, z, radius, 0, shadow)
    band(radius - 0.13, z + 0.03, radius, z + 0.03, iron)
    band(radius, 0, radius + 0.12, 0.16, bright)
    band(radius + 0.12, 0.16, radius + 0.31, 0.09, i % 2 ? ash : shadow)
    band(radius + 0.31, 0.09, radius + 0.42, 0, bright)
    if (i % 2) {
      band(radius + 0.5, 0.012, radius + 0.85, 0.012, ash)
      face([arc(i + 0.5, radius + 0.54, 0.02), arc(i + 0.86, radius + 0.68, 0.02),
        arc(i + 0.5, radius + 0.83, 0.02), arc(i + 0.14, radius + 0.68, 0.02)], shadow)
    }
  }
  for (const s of [-1, 1]) {
    const cx = x + s * (radius + 0.25)
    for (let i = -1; i <= 1; i++) {
      const col = cx + i * 0.19
      box(col - 0.086, base, 0, col + 0.086, spring, i ? 0.16 : 0.23, i ? ash : bright)
      face([[col - 0.16, spring, 0.29], [col + 0.16, spring, 0.29],
        [col, spring - 0.36, 0.29]], bright)
    }
    box(cx - 0.33, spring - 0.44, 0, cx + 0.33, spring, 0.26, shadow)
    for (const y of [base, spring - 0.51, spring]) box(cx - 0.41, y, 0, cx + 0.41, y + 0.09, 0.34, bright)
  }
  if (!entry) {
    for (let i = 0; i <= 4; i++) {
      const col = left + radius * i / 2
      box(col - 0.045, base, z, col + 0.045, spring, z + 0.09, iron)
    }
    for (let y = base + 0.62; y < spring; y += 0.69) box(left, y, z, right, y + 0.04, z + 0.06, iron)
    box(x - 0.075, base, z, x + 0.075, spring + radius, z + 0.12, bronze)
    box(left, 0, 0, right, 0.62, 0.48, ash)
    for (const y of [0.7, 1.15]) box(left, y, 0.36, right, y + 0.05, 0.45, iron)
    for (let i = 0; i <= 26; i++) {
      const p = left + 2 * radius * i / 26
      box(p - 0.023, 0.62, 0.38, p + 0.023, i % 2 ? 1.26 : 1.38, 0.43, iron)
    }
    return
  }
  for (let i = 0; i < 3; i++) box(left - 0.2, -0.15, 0, right + 0.2, (3 - i) * 0.17, 1.25 - i * 0.31, shadow)
  for (const s of [-1, 1]) {
    const cx = x + s * 0.68, lamp = x + s * (radius + 0.97)
    box(cx - 0.65, base, z, cx + 0.65, 3.55, z + 0.06, bronze)
    box(cx - 0.56, 1, z + 0.06, cx + 0.56, 3.39, z + 0.09, iron)
    box(lamp - 0.18, 4.73, 0, lamp + 0.18, 5.52, 0.35, bronze)
    box(lamp - 0.1, 4.83, 0.35, lamp + 0.1, 5.41, 0.37, 0xd3a65f)
    box(cx + s * 1.38 - 0.18, -0.2, 0, cx + s * 1.38 + 0.18, 1.32, 1.44, ash)
  }
  if (x < 10) return
  const edge = (i, d) => [x + i * 0.23, 3.06 + 0.64 * (1 - i * i / 64), d]
  for (let i = -8; i < 8; i++) {
    face([edge(i, -0.1), edge(i + 1, -0.1), edge(i + 1, 3.5), edge(i, 3.5)], 0x534e59)
  }
  for (const col of [x - 1.84, x + 1.84]) box(col - 0.035, -0.2, 3.42, col + 0.035, 3.08, 3.49, bronze)
}

function shoulder({ box }, l, r, x) {
  const levels = [8.25, 12.04, 15.82]
  let bottom = 7.65
  for (const y of levels) {
    box(l, bottom, -2, r, y, 0, stone)
    let a = l
    for (const p of [x - 2.61, x, x + 2.61]) {
      box(a, y, -2, p - 0.45, y + 1.73, 0, stone)
      box(p - 0.45, y, -2, p + 0.45, y + 1.73, -0.21, pane, 9.25)
      for (let i = 1; i <= 3; i++) {
        const t = p - 0.45 + i * 0.225
        box(t - 0.015, y, -0.21, t + 0.015, y + 1.73, -0.17, bronze)
      }
      for (const h of [y + 0.54, y + 1.19, y + 1.44]) box(p - 0.45, h, -0.21, p + 0.45, h + 0.04, -0.15, bronze)
      a = p + 0.45
    }
    box(a, y, -2, r, y + 1.73, 0, stone)
    bottom = y + 1.73
  }
  box(l, bottom, -2, r, 19.4, 0, stone)
  box(l, 19.19, 0, r, 19.4, 0.18, bright)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face, length } = f
  mass(f, ring, fit)
  for (const [l, r, x] of [[0, 9.2, 4.83], [33.5, length, 38.25]]) {
    shoulder(f, l, r, x)
    box(l, -1.4, -2, x - 1.68, 7.65, 0, stone)
    box(x + 1.68, -1.4, -2, r, 7.65, 0, stone)
    opening(f, x, true, 4.55, 1.68)
  }
  let start = 9.2
  for (const x of fit.lights) {
    box(start, -1.4, -2, x - 2.57, 14.7, 0, stone)
    opening(f, x, false, 10.32, 2.57)
    start = x + 2.57
  }
  box(start, -1.4, -2, 33.5, 14.7, 0, stone)
  box(9.2, 14.7, -2, 33.5, 19.4, 0, stone)
  // The narrow pierced course below the high parapet reads through the canopy.
  box(9.2, 18.28, 0, 33.5, 18.49, 0.26, ash)
  for (let i = 0; i < 32; i++) {
    const x = 9.54 + i * 0.76
    face([[x - 0.33, 18.9, 0.03], [x, 19.19, 0.03], [x + 0.33, 18.9, 0.03], [x, 18.61, 0.03]], shadow)
    face([[x - 0.2, 18.9, 0.05], [x, 19.07, 0.05], [x + 0.2, 18.9, 0.05], [x, 18.73, 0.05]], bright)
  }
}
