import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Clinton Street: the photograph looks north along the fence, not at the whole building.
const brick = 0xac684d, render = 0xc68869, stone = 0xddd6c8, mortar = 0xbda894
const iron = 0x292932, edge = 0x8b8883, cloth = 0x91324c, lining = 0x562634, light = 0xf9f3e3
const pi = Math.PI

function shell(f, ring, [ridge, height, left, right]) {
  const { face, box, length: w } = f
  const [a, b] = [ring[0], ring[5]]
  const u = (b[0] - a[0]) * TILE / 4096 / w, v = (b[1] - a[1]) * TILE / 4096 / w
  const local = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const at = ([x, z], y) => [x, y, z]
  const wall = (p, q, h, k, color) => face([at(p, -0.6), at(q, -0.6), at(q, k), at(p, h)], color)
  const cap = (x, z) => height - Math.max(left * (ridge - x - z * 0.01116), right * (x + z * 0.01116 - ridge))
  const peak = (z) => [ridge - z * 0.01116, height, z]
  const back = [local[11], local[6]]
  const front = [[0.02, -1.72], [w + 0.02, -1.72]]
  for (let i = 0; i < 2; i++) {
    const p = front[i], q = back[i], h = cap(...p), k = cap(...q)
    wall(p, q, h, k, brick)
    face([at(p, h), at(q, k), peak(q[1]), peak(p[1])], 0x706962, 5)
    for (const s of [p, q]) wall(s, [peak(s[1])[0], s[1]], cap(...s), height, brick)
  }
  for (const [l, r] of [[0, 4.25], [11.14, w]]) {
    // The laser resolves the two projecting parapets, not their ornament.
    box(l, -0.55, -1.78, r, 12.13, 0, brick)
    box(l - 0.055, 12.12, -1.79, r + 0.055, 12.23, 0.07, stone)
  }
  const tail = [10, 9, 8, 7].map(i => local[i])
  for (let i = 1; i < tail.length; i++) wall(tail[i - 1], tail[i], 6.98, 6.98, brick)
  face(tail.map(p => at(p, 6.98)), 0x77716c, 5)
}

function portal({ box, face }, c) {
  box(11.14, -0.1, 0, 14.46, 2.79, 0.04, render)
  box(11.05, 2.79, -0.02, 14.49, 2.92, 0.085, stone)
  const arch = (i) => [c + 0.69 * Math.cos(pi * i / 20), 1.43 + 0.69 * Math.sin(pi * i / 20), 0.061]
  for (let i = 0; i < 20; i++) face([[c, 1.43, 0.061], arch(i), arch(i + 1)], 0x211d22)
  box(c - 0.69, -0.12, 0.05, c + 0.69, 1.431, 0.062, 0x211d22)
  for (const dx of [-0.3, 0.3]) {
    box(c + dx - 0.291, 0, 0.06, c + dx + 0.291, 1.39, 0.084, 0x553a30)
    box(c + dx - 0.23, 0.29, 0.082, c + dx + 0.23, 1.29, 0.1, 0x36313a, 9.375)
  }
  box(11.38, 1.46, 0.04, 11.93, 2.48, 0.115, stone)
  box(11.42, 1.5, 0.11, 11.89, 2.28, 0.125, 0x543e44)
  // Only the bottom of this window is in frame.
  box(11.53, 3.11, 0, 13.66, 4.66, 0.03, 0x686675, 9.375)
  for (const x of [11.53, 12.57, 13.62]) box(x, 3.09, 0, x + 0.043, 4.69, 0.089, iron)
  for (const y of [3.11, 3.81, 4.64]) box(11.52, y, 0.03, 13.68, y + 0.046, 0.09, iron)
  for (let i = 0; i <= 16; i++) {
    const x = 11.51 + i * 0.136
    box(x, 2.93, 0.205, x + 0.021, 3.43, 0.23, iron)
  }
  box(11.49, 3.43, 0.2, 13.72, 3.48, 0.24, iron)
  box(11.43, 2.91, -0.01, 13.77, 3.05, 0.28, stone)
}

function canopy({ face, box }, [c, w, d, h, rise, fall]) {
  const point = (i, z, inset = 0) => [
    c + (w - inset) * Math.cos(pi * i / 24),
    h + (z / d - 1) * fall + (rise - inset) * Math.sin(pi * i / 24), z,
  ]
  for (let i = 0; i < 24; i++) {
    const panel = (z, t, inset, color) => face([point(i, z, inset), point(i + 1, z, inset),
      point(i + 1, t, inset), point(i, t, inset)], color, 0, 0.72 + 0.28 * Math.sin(pi * i / 24))
    panel(0, d, 0, cloth)
    panel(0, d, 0.018, lining)
    for (const z of [0.11, 1.08, 2.1, d]) panel(z - 0.037, z, 0.036, edge)
    face([[c, h, d], point(i, d), point(i + 1, d)], cloth)
  }
  for (const x of [c - w, c + w]) {
    box(x - 0.022, 0, d - 0.05, x + 0.022, h, d, iron)
    for (const y of [0, 0.1]) {
      const end = (z, t) => [x, point(0, z)[1] - t, z]
      face([end(0, y), end(0, y + 0.1), end(d, y + 0.1), end(d, y)], y ? edge : cloth)
    }
  }
  box(c - w, h - 0.025, d - 0.03, c + w, h + 0.009, d + 0.01, light)
  for (let i = 0; i < 6; i++) {
    const p = (j, r) => [c + r * Math.sin(j * pi / 3), h + 0.316 + r * Math.cos(j * pi / 3), d + 0.014]
    face([p(i, 0.246), p(i + 2, 0.246), p(i + 2, 0.173), p(i, 0.173)], light)
  }
}

function stairs({ face, box }) {
  box(6.36, 2.44, -1.72, 9, 5.46, -1.67, 0x4c3930)
  box(7.65, 2.45, -1.68, 7.7, 5.46, -1.63, iron)
  for (let j = 0; j < 15; j++) {
    const y = 2.5 - j / 6, z = -0.86 + j * 0.254
    box(5.16, -0.15, j ? z - 0.254 : -1.75, 10.23, y - 0.04, z, render)
    box(5.13, y - 0.04, j ? z - 0.254 : -1.72, 10.26, y, z + 0.033, stone)
    if (j && j % 3 && j < 14) continue
    for (const x of [5.24, 10.14]) box(x - 0.02, y, z - 0.07, x + 0.02, y + 0.91, z - 0.027, iron)
  }
  for (const x of [5.24, 10.14]) {
    for (const y of [3.18, 3.4]) {
      const p = (j, t) => [x, y - j / 6 + t, -0.9 + j * 0.254]
      face([p(0, 0), p(14, 0), p(14, 0.042), p(0, 0.042)], iron)
    }
  }
}

function court({ box, face }) {
  function fence(a, b, z, t) {
    const n = Math.round(Math.hypot(b - a, t - z) / 0.132)
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, d = z + (t - z) * i / n
      box(x - 0.012, i % 7 ? 0.13 : 0, d - 0.012, x + 0.012, 1.616, d + 0.012, iron)
      for (const [u, v] of [[0.03, 0], [0, 0.03]]) {
        face([[x - u, 1.606, d - v], [x + u, 1.606, d + v], [x, 1.707, d]], iron)
      }
    }
    for (const y of [0.13, 1.51]) box(a - 0.015, y, z - 0.015, b + 0.015, y + 0.033, t + 0.015, iron)
  }
  fence(0.32, 6.23, 3.05, 3.05)
  fence(9.21, 12.26, 3.05, 3.05)
  fence(12.26, 12.26, 1.54, 3.05)
  fence(14.1, 14.1, 1.54, 3.05)
  fence(14.1, 14.7, 1.54, 1.54)
  for (const x of [6.23, 9.21]) box(x - 0.045, 0, 3, x + 0.045, 3.03, 3.1, iron)
  for (let i = 0; i < 24; i++) {
    const p = (j, s) => [6.23 + 2.98 * j / 24, 2.91 + 0.41 * Math.sin(pi * j / 24) + s, 3.048]
    face([p(i, 0), p(i + 1, 0), p(i + 1, 0.078), p(i, 0.078)], iron)
  }
  box(14.45, -0.1, 1.29, 14.95, 2.32, 1.8, mortar)
  for (let i = 0; i < 29; i++) box(14.442, i * 0.08, 1.282, 14.958, i * 0.08 + 0.071, 1.808, brick)
  box(14.4, 2.32, 1.24, 15, 2.395, 1.85, stone)
  for (const x of [12.19, 14.19]) {
    box(x - 0.039, 0, 1.52, x + 0.039, 2.12, 1.6, iron)
    const globe = (i, j) => {
      const t = pi * 2 * i / 12, a = j * pi / 8, r = 0.175 * Math.sin(a)
      return [x + r * Math.cos(t), 2.254 + 0.176 * Math.cos(a), 1.56 + r * Math.sin(t)]
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 8; j++) {
        const p = [globe(i, j), globe(i + 1, j), globe(i + 1, j + 1), globe(i, j + 1)]
        face(j === 0 ? p.slice(1) : j === 7 ? p.slice(0, 3) : p, light, 0, 1 - j * 0.034)
      }
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[5], -0.68)
  shell(f, ring, fit.gable)
  portal(f, fit.canopy[0])
  canopy(f, fit.canopy)
  stairs(f)
  court(f)
}
