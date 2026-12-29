import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// The shallow valley crosses the long side walls, well ahead of the rear notch.
function envelope({ face, box }, ring, color) {
  const [[x, z], [X, Z]] = ring
  const scale = TILE / 4096 / Math.hypot(X - x, Z - z)
  const height = (d) => 16.826 + (d - 9.444) * (d < 9.444 ? -0.03494 : 0.03348)
  const [a, b, c, d, e, f] = ring.map(([u, v]) => {
    const s = scale * ((u - x) * (X - x) + (v - z) * (Z - z))
    const depth = scale * ((u - x) * (Z - z) - (v - z) * (X - x))
    return [s, height(depth), -depth]
  })
  const valley = (p, q) => [p[0] - (q[0] - p[0]) * 9.444 / q[2], height(9.444), -9.444]
  const l = valley(a, f), r = valley(b, c)
  for (const patch of [[a, b, r, l], [l, r, c, d], [l, d, e, f]]) face(patch, 0x716b68, 5)
  const edges = [b, r, c, d, e, f, l, a]
  const base = ([u, , v]) => [u, -0.5, v]
  for (let i = 1; i < edges.length; i++) {
    const p = edges[i - 1], q = edges[i]
    face([base(p), base(q), q, p], color, 0, i < 3 ? 0.84 : 0.74)
  }
  // The west wall shows a low change of colour above the adjacent wall.
  const side = (p, y) => [p[0] - 0.014, y, p[2]]
  face([side(a, 0), side(l, 0), side(l, 4.6), side(a, 4.6)], 0xb69f8e, 0, 0.74)
  // Only clusters of elevated returns; shapes and extents are estimates.
  for (const [left, right, near, far, h] of [
    [0, 0.45, 1.83, 3, 19.5], [6.52, 7.12, 1.5, 3.4, 19.6],
    [0, 1.1, 9.27, 10.4, 19.1], [3.72, 4.6, 16.7, 17.96, 19.2],
  ]) box(left, 16.7, -far, right, h, -near, color)
}

const stone = 0xd5c6b4, lit = 0xf3e7d0, shadow = 0x897163, brick = 0xbf8167
const iron = 0x873f37, sash = 0x342d2b, glass = 0x536678

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function windowBay(f, x, low, high, w) {
  const { box } = f, l = x - w, r = x + w, rail = high - 0.65
  panel(f, l, low, r, high, -0.18, glass, 9.375)
  for (const u of [l, r - 0.08]) box(u, low, -0.19, u + 0.08, high, -0.09, sash)
  for (const y of [low, rail, high - 0.085]) box(l, y, -0.19, r, y + 0.085, -0.07, sash)
  box(x - 0.035, low, -0.19, x + 0.035, rail, -0.085, sash)
  for (const u of [l - 0.11, r]) box(u, low, -0.21, u + 0.11, high, 0.095, stone)
  box(l - 0.15, high, -0.22, r + 0.15, high + 0.09, 0.13, lit)
}

// Oval shield and radiating stonework; the carvings themselves are unresolved.
function tablet({ face, box }, x, y, attic) {
  const w = attic ? 1.1 : 0.79, h = attic ? 1.22 : 0.9
  const edge = (i, s, z) => {
    const a = Math.PI * i / 18
    return [x + w * Math.cos(a) * s, y + (attic ? 0.52 : 0) + (attic ? h - 0.52 : h) * Math.sin(a) * s, z]
  }
  if (attic) box(x - w, y, 0.01, x + w, y + 0.52, 0.14, stone)
  for (let i = 0; i < 18; i++) {
    face([[x, y + (attic ? 0.52 : 0), 0.142], edge(i, 1, 0.142), edge(i + 1, 1, 0.142)], i % 2 ? stone : shadow)
    face([edge(i, 1, 0.14), edge(i + 1, 1, 0.14), edge(i + 1, 1.01, 0.245), edge(i, 1.01, 0.245)], stone)
    face([edge(i, 1.01, 0.245), edge(i + 1, 1.01, 0.245), edge(i + 1, 0.91, 0.245), edge(i, 0.91, 0.245)], lit)
    face([edge(i, 0.91, 0.245), edge(i, 0.91, 0.14), edge(i + 1, 0.91, 0.14), edge(i + 1, 0.91, 0.245)], shadow)
    const p = (j, s, z) => [x + 0.26 * s * Math.cos(j * Math.PI / 9), y + h * 0.45 + 0.31 * s * Math.sin(j * Math.PI / 9), z]
    face([p(i, 1, 0.14), p(i + 1, 1, 0.14), p(i + 1, 0.76, 0.28), p(i, 0.76, 0.28)], i % 2 ? stone : lit)
    face([[x, y + h * 0.45, 0.3], p(i, 0.76, 0.28), p(i + 1, 0.76, 0.28)], lit)
  }
}

function rail({ box, face }, l, r, y, depth, count) {
  const z = depth - 0.035, h = y + (count < 8 ? 0.42 : 0.76), step = (r - l) / count
  for (const t of [y + 0.05, h - 0.14, h]) box(l, t, z - 0.025, r, t + 0.035, z + 0.025, iron)
  for (const u of [l, r - 0.04]) {
    box(u, y, 0, u + 0.04, h + 0.03, 0.04, iron)
    box(u, h, 0, u + 0.04, h + 0.035, z, iron)
    for (let t = 0.15; t < z - 0.04; t += 0.15) box(u, y, t, u + 0.04, h, t + 0.03, iron)
  }
  for (let i = 0; i <= count; i++) {
    const x = l + i * step
    box(x - 0.017, y, z - 0.017, x + 0.017, h, z + 0.017, iron)
    if (i === count) break
    const p = (j, scale) => [x + step * (0.5 + 0.45 * scale * Math.cos(j * Math.PI / 4)),
      (h + y - 0.07) / 2 + (h - y - 0.18) * 0.47 * scale * Math.sin(j * Math.PI / 4), z]
    for (let j = 0; j < 8; j++) face([p(j, 1), p(j + 1, 1), p(j + 1, 0.78), p(j, 0.78)], iron)
  }
}

function base(f) {
  const { box, length: w } = f
  panel(f, 0, -0.5, w, 4.97, -0.33, shadow)
  for (let i = -1; i < 10; i++) {
    const y = i * 0.5
    const spans = i < 3 ? [[0, 4.6], [6.24, w]] : i < 8 ? [[0, 0.89], [2.37, 4.6], [6.24, w]] : [[0, w]]
    for (const [l, r] of spans) box(l, y, -0.32, r, y + 0.477, 0.025, stone)
  }
  windowBay(f, 1.63, 1.5, 4, 0.74)
  for (let i = 0; i <= 12; i++) {
    const x = 0.93 + i * 0.116
    box(x, 1.5, 0.125, x + 0.028, 2.01, 0.16, sash)
  }
  box(0.89, 1.97, 0.12, 2.37, 2.02, 0.165, sash)
  box(0.72, 1.39, -0.03, 2.54, 1.5, 0.24, shadow)
  for (let i = 0; i < 8; i++) box(0.89, 3.43 + 0.069 * i, -0.07, 2.37, 3.46 + 0.069 * i, 0.02, stone)
  const wood = 0xa25f35
  box(4.6, -0.1, -0.32, 6.24, 4, -0.24, wood)
  for (const x of [4.71, 5.47]) {
    panel(f, x, 2.37, x + 0.66, 3.06, -0.219, 0x364452, 9.375)
    for (const y of [0.25, 1.21]) {
      box(x, y, -0.24, x + 0.66, y + 0.89, -0.206, 0x774128)
      box(x + 0.06, y + 0.06, -0.21, x + 0.6, y + 0.83, -0.19, wood)
    }
  }
  box(5.37, 0, -0.24, 5.46, 3.21, -0.17, wood)
  panel(f, 4.7, 3.26, 6.14, 3.89, -0.22, 0x372f32, 9.375)
  box(4.6, 3.11, -0.24, 6.24, 3.26, -0.105, wood)
  box(4.43, -0.16, -0.32, 6.41, 0.085, 0.18, shadow)
  for (const x of [0.54, 2.75, 4.22, 6.75]) {
    box(x - 0.16, 3.93, 0, x + 0.16, 4.96, 0.24, shadow)
    for (const [y, d] of [[4, 0.3], [4.17, 0.42], [4.34, 0.58], [4.51, 0.72], [4.68, 0.84], [4.85, 0.96]]) {
      box(x - 0.19, y, 0.03, x + 0.19, y + 0.17, d, stone)
    }
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box, length: w } = f
  envelope(f, spec.ring, brick)
  base(f)
  panel(f, 0, 5, w, 17.16, -0.31, shadow)
  for (const [y, h, color, spans] of [
    [5.34, 8.53, brick, [[0, 1.48], [2.8, 4.5], [5.82, w]]],
    [8.53, 10.32, brick, [[0, w]]],
    [10.32, 12.42, brick, [[0, 1.48], [2.8, 4.5], [5.82, w]]],
    [12.42, 13.6, stone, [[0, w]]],
    [13.6, 16.08, 0x5d626a, [[0, 1.57], [2.71, 4.59], [5.73, w]]],
    [16.08, 17.16, 0x5d626a, [[0, w]]],
  ]) for (const [l, r] of spans) box(l, y, -0.28, r, h, 0, color)
  for (const x of [0, 1.25, 2.82, 4.27, 5.84, w - 0.22]) box(x, 5.35, -0.02, x + 0.22, 12.44, 0.07, lit)
  for (const x of [2.14, 5.16]) {
    windowBay(f, x, 5.36, 8.53, 0.66)
    tablet(f, x, 8.62, false)
    for (const u of [x - 0.65, x + 0.48]) box(u, 9.95, 0, u + 0.17, 10.15, 0.24, stone)
    box(x - 0.18, 9.87, 0, x + 0.18, 10.15, 0.23, lit)
    windowBay(f, x, 10.32, 12.42, 0.66)
    box(x - 0.93, 10.15, -0.02, x + 0.93, 10.32, 0.33, stone)
    rail(f, x - 0.88, x + 0.88, 10.32, 0.33, 7)
    windowBay(f, x, 13.6, 16.08, 0.57)
    for (const u of [x - 0.99, x + 0.6]) {
      box(u, 13.6, -0.03, u + 0.39, 16.18, 0.125, lit)
      box(u - 0.04, 15.84, 0, u + 0.43, 16, 0.22, stone)
    }
    tablet(f, x, 16.17, true)
  }
  for (const [top, depth] of [[5.35, 1.1], [13.6, 0.84]]) {
    box(0, top - 0.45, -0.1, w, top - 0.19, depth - 0.13, shadow)
    box(0, top - 0.19, -0.1, w, top - 0.075, depth, lit)
    box(0, top - 0.075, -0.1, w, top, depth - 0.04, stone)
    rail(f, 0.075, w - 0.075, top, depth - 0.065, 28)
  }
  box(0, 12.57, -0.05, w, 12.66, 0.17, lit)
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) * w / 14
    box(x - 0.085, 12.83, 0, x + 0.085, 13.21, 0.28, stone)
    box(x - 0.1, 13.02, 0.12, x + 0.1, 13.15, 0.49, lit)
  }
}
