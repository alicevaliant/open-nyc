import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xd8c3a8, shade = 0x9a8065, cream = 0xe6d5bd, iron = 0x24252c
const glass = 0x506075

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

// Carry each recessed joint horizontally to the next arch or corner.
function course(f, l, r, y, h) {
  const strip = (a, b, z, d, color) => f.face([[l, a, z], [r, a, z], [r, b, d], [l, b, d]], color)
  strip(y, y + 0.047, -0.054, 0, shade)
  strip(y + 0.047, h - 0.047, 0, 0, stone)
  strip(h - 0.047, h, 0, -0.054, cream)
}

function arc(x, y, r, t, z) {
  return [x + r * Math.cos(t), y + r * Math.sin(t), z]
}

function band(f, x, y, r, s, z, color, n = 24) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * i / n, b = Math.PI * (i + 1) / n
    f.face([arc(x, y, r, a, z), arc(x, y, r, b, z), arc(x, y, s, b, z), arc(x, y, s, a, z)], color)
  }
}

function arch(f, x, half, sill, spring, r, cap, entry, lower) {
  const { face, box } = f
  const reach = lower ? 2.02 : 1.55
  const n = lower ? 10 : 8
  const m = lower ? 5 : 6
  const dr = lower ? 0.035 : 0.027
  for (const side of [-1, 1]) {
    const edge = x + half * side, jamb = x + r * side
    for (let i = 0; i < n; i++) {
      course(f, jamb, edge, sill + (spring - sill) * i / n, sill + (spring - sill) * (i + 1) / n)
    }
    face([[jamb, sill, 0], [jamb, spring, 0], [jamb, spring, -0.31], [jamb, sill, -0.31]], shade)
    for (let i = 0; i < m; i++) {
      course(f, x + reach * side, edge, spring + (cap - spring) * i / m, spring + (cap - spring) * (i + 1) / m)
    }
    // Fan out to a rectangular boundary, not a semicircular applied surround.
    const count = m + 3
    const outer = j => [x + reach * side * (1 - Math.max(0, j - m) / 3), spring + (cap - spring) * Math.min(1, j / m), 0]
    const inner = (j, z) => arc(x, spring, r, (side < 0 ? Math.PI : 0) + side * Math.PI * j / (2 * count), z)
    for (let i = 0; i < count; i++) {
      const a = inner(i, 0), b = inner(i + 1, 0), p = outer(i), q = outer(i + 1)
      face([a, p, q, b], stone)
      face([a, b, inner(i + 1, -0.31), inner(i, -0.31)], shade, 0, 0.73)
      face([[x, spring, -0.31], inner(i, -0.31), inner(i + 1, -0.31)], glass, 9.375)
      const inset = (u, v) => [u[0] + (v[0] - u[0]) * 0.13, u[1] + (v[1] - u[1]) * 0.13, 0.011]
      if (i < count - 1) face([inset(b, a), inset(q, p), [q[0], q[1], 0.017], [b[0], b[1], 0.017]], 0x665543)
    }
  }
  band(f, x, spring, r - 0.105, r, -0.22, iron)
  band(f, x, spring, r * 0.49, r * 0.49 + dr, -0.206, iron)
  for (let i = 1; i < 8; i++) {
    const t = i * Math.PI / 8, lo = i % 2 === 1 ? r * 0.49 : 0.057
    face([arc(x, spring, lo, t - dr / (2 * lo), -0.19), arc(x, spring, r - 0.08, t - 0.017, -0.19),
      arc(x, spring, r - 0.08, t + 0.017, -0.19), arc(x, spring, lo, t + dr / (2 * lo), -0.19)], iron)
  }
  box(x - r, spring - 0.095, -0.31, x + r, spring + 0.062, -0.135, iron)
  panel(f, x - r, sill, x + r, spring, -0.31, entry ? 0x273043 : glass, 9.375)
  for (const side of [-1, 1]) {
    for (const dx of [r - 0.063, r * 0.585]) {
      const u = x + dx * side
      box(u - 0.052, sill, -0.32, u + 0.052, spring - 0.07, -0.157, iron)
    }
    for (const dx of [r * 0.185, r * 0.365]) {
      const u = x + dx * side
      panel(f, u - 0.012, sill, u + 0.012, spring - 0.1, -0.257, iron)
    }
  }
  for (let i = 1; i < 7; i++) {
    const y = sill + (spring - sill) * i / 7
    panel(f, x - r, y - 0.017, x + r, y + 0.017, -0.231, iron)
  }
  box(x - 0.037, sill, -0.32, x + 0.037, spring - 0.066, -0.188, iron)
  if (entry) {
    box(x - r, 3.28, -0.312, x + r, 3.47, -0.122, iron)
    for (const side of [-1, 1]) {
      const u = x + side * r * 0.305
      box(u - 0.36, sill, -0.32, u + 0.36, sill + 0.73, -0.12, iron)
      box(x + side * 0.112 - 0.025, 1.8, -0.155, x + side * 0.112 + 0.025, 2.24, -0.06, 0xad8c5d)
    }
  } else box(x - r, sill, -0.31, x + r, sill + 0.072, 0.036, cream)
}

// Oval cartouche and flanking scrollwork reduced to their silhouette and rim.
function crest(f, x, y) {
  const { face, box } = f
  const oval = (i, r, d) => [x + 0.534 * r * Math.cos(i * Math.PI / 14), y + 0.826 * r * Math.sin(i * Math.PI / 14), d]
  for (let i = 0; i < 28; i++) {
    for (const [a, z, b, d, c] of [[1, 0.14, 0.91, 0.43, shade], [0.91, 0.43, 0.74, 0.47, cream], [0.74, 0.47, 0.62, 0.31, shade]]) {
      face([oval(i, a, z), oval(i + 1, a, z), oval(i + 1, b, d), oval(i, b, d)], c)
    }
    face([oval(i, 0.62, 0.31), oval(i + 1, 0.62, 0.31), [x, y, 0.42]], stone)
  }
  for (const sign of [-1, 1]) {
    for (const [h, w] of [[0.13, 1.12], [-0.17, 0.93], [-0.42, 0.72]]) {
      const u = x + sign * w
      face([[x + sign * 0.33, y + h - 0.31, 0.27], [u, y + h + 0.24, 0.23], [u, y + h - 0.08, 0.36]], cream)
      face([[x + sign * 0.33, y + h - 0.31, 0.27], [u, y + h - 0.08, 0.36], [u - sign * 0.24, y + h - 0.29, 0.145]], shade)
    }
  }
  box(x - 0.16, y + 0.71, 0, x + 0.16, y + 0.94, 0.31, shade)
}

function lamp({ box, face }, x, y) {
  box(x - 0.072, y - 0.24, -0.051, x + 0.072, y + 0.03, 0.44, iron)
  box(x - 0.18, y + 0.03, 0.21, x + 0.18, y + 0.57, 0.56, 0xf8edc4)
  for (const u of [x - 0.194, x + 0.158]) box(u, y, 0.54, u + 0.036, y + 0.6, 0.578, iron)
  for (const h of [0, 0.57]) box(x - 0.23, y + h, 0.146, x + 0.23, y + h + 0.057, 0.622, iron)
  const corners = [[x - 0.23, 0.15], [x + 0.23, 0.15], [x + 0.23, 0.62], [x - 0.23, 0.62]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    face([[a[0], y + 0.627, a[1]], [b[0], y + 0.627, b[1]], [x, y + 0.81, 0.38]], iron)
  }
}

function attic(f, x, half, y, top, r) {
  const { box } = f
  for (const side of [-1, 1]) {
    const u = x + r * side
    for (let i = 0; i < 6; i++) {
      course(f, u, x + side * half, y + (top - y) * i / 6, y + (top - y) * (i + 1) / 6)
    }
    box(u - 0.036, y, -0.32, u + 0.036, top, 0.005, shade)
    for (const t of [0.396, 0.764]) panel(f, x + side * t - 0.016, y, x + side * t + 0.016, top, -0.18, iron)
  }
  panel(f, x - r, y, x + r, top, -0.31, glass, 9.375)
  box(x - 0.032, y, -0.31, x + 0.032, top, -0.154, iron)
  for (let i = 1; i < 4; i++) {
    const h = y + i * (top - y) / 4
    panel(f, x - r, h, x + r, h + (i === 2 ? 0.062 : 0.031), -0.151, iron)
  }
  box(x - r, top, -0.32, x + r, top + 0.058, -0.02, shade)
}

function shell(f, ring, roof) {
  const { face, box, length: w } = f
  const [[x, z], [u, v]] = ring, scale = TILE / 4096
  const rear = ring.slice(2).reverse().map(([p, q]) => [
    ((p - x) * (u - x) + (q - z) * (v - z)) * scale ** 2 / w,
    ((p - x) * (v - z) - (q - z) * (u - x)) * scale ** 2 / w,
  ])
  const sections = [[0, 0], [7.31, 0], [13.05, 1], [13.05, 3], [null, 3]].map(([d, patch]) =>
    rear.map(([a, b], i) => {
      const depth = d ?? b
      return [w * i + (a - w * i) * depth / b, roof[patch][1] + depth * roof[patch][2], -depth]
    }))
  const foot = ([x, , z]) => [x, -0.51, z]
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    face([a[0], a[1], b[1], b[0]], i === 3 ? shade : 0x716d69, i === 3 ? 0 : 5)
    if (i !== 3) for (const j of [0, 1]) face([foot(a[j]), foot(b[j]), b[j], a[j]], 0xb39980, 0, j ? 0.88 : 0.72)
  }
  const [a, b] = sections.at(-1)
  face([foot(a), foot(b), b, a], shade)
  for (const [l, r, d, e, i] of [[0.32, 4.91, 13.05, 21.6, 2], [6, 9.54, 19.1, 21.7, 4], [0.32, 5.62, 21.6, 24.58, 5]]) {
    box(l, 15.02, -e, r, roof[i][1], -d, 0x948880, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, box } = f
  const [low, high, top] = fit.tiers
  shell(f, ring, fit.roof)
  box(0, -0.51, -0.5, w, low[0], 0.08, shade)
  for (let i = 0; i < 5; i++) {
    box(0.67, -0.072, 0.06, 4.32, low[0] * (1 - i / 5), 0.68 + i * 0.285, stone)
  }
  for (const x of fit.axes) {
    arch(f, x, w / 6, ...low, 7.26, x === fit.axes[0], true)
    arch(f, x, w / 6, ...high, 12.98, false, false)
    attic(f, x, w / 6, ...top)
  }
  for (const x of [0.83, 4.14]) lamp(f, x, 3.18)
  crest(f, fit.axes[1], 7.25)
  // The banner over the doorway hangs perpendicular to the wall.
  box(2.42, 7.02, 0, 2.48, 7.08, 1.6, iron)
  box(2.43, 4.83, 0.41, 2.47, 7.02, 1.49, 0x993e4b)
  for (const [y, h, z] of [[7.26, 7.6, 0.131], [12.98, 13.315, 0.095]]) box(0, y, -0.34, w, h, z, cream)
  for (let i = 0; i < 60; i++) band(f, w * (i + 0.5) / 60, 7.391, 0.057, 0.107, 0.144, shade, 5)
  for (let i = 0; i < 6; i++) course(f, 0, w, top[1] + i * 0.35, top[1] + (i + 1) * 0.35)
  box(0, 17.44, -0.18, w, 18.04, 0.036, shade)
  for (let i = 0; i < 23; i++) {
    const x = (i + 0.5) * w / 23
    box(x - 0.132, 17.53, 0.014, x + 0.132, 18.01, 0.307, stone)
    box(x - 0.169, 17.77, 0.033, x + 0.169, 18.04, 0.521, cream)
  }
  box(0, 18.04, -0.36, w, 18.18, 0.629, cream)
  box(0, 18.18, -0.343, w, 18.39, 0.553, 0xa19084)
}
