import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Young House. The stone front continues as a screen above the low terrace.
const stone = 0xd9cec1, cap = 0xeee4d6, reveal = 0x968979, trim = 0xc1b2a1
const sash = 0x695f54, bronze = 0x383331, roof = 0x847d74

function shell({ face, box, length }, ring, { step, deck, rear, crown }) {
  const [[x, z], [r, s]] = ring, scale = (TILE / 4096) ** 2 / length
  const p = ring.map(([a, b]) => [((a - x) * (r - x) + (b - z) * (s - z)) * scale,
    ((a - x) * (z - s) + (b - z) * (r - x)) * scale])
  const cross = ([u, v], [a, b]) => [u + (a - u) * (-step - v) / (b - v), -step]
  const l = cross(p[0], p.at(-1)), t = cross(p[1], p[2])
  function volume(points, h, bottom) {
    const top = points.map(([x, z]) => [x, h, z])
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => top[j]), roof, 5)
    for (let i = 0; i < top.length; i++) {
      const a = top[i], b = top[(i + 1) % top.length]
      if (i === 0 && bottom == null) continue
      const y = i === 0 ? bottom : -0.62
      face([[a[0], y, a[2]], [b[0], y, b[2]], b, a], i === 0 ? trim : 0x9c8f80, 0, i === 0 ? 1 : 0.79)
    }
  }
  volume([p[0], p[1], t, l], deck, null)
  volume([l, t, ...p.slice(2)], rear, deck)
  box(0, deck, -1.15, length, crown, -0.012, trim)
  // Raised transverse strip, broad central mass, smaller mixed rear cluster.
  for (const [a, d, b, e, h] of [[1.98, 9, 11.2, 12, 30.78], [3.05, 14.05, 12.01, 20.38, 30.84],
    [8.1, 23.2, 11.48, 26.22, 30.79], [7.06, 6.1, 8.89, 8.9, 29.15]]) {
    box(a, rear, -e, b, h - 0.13, -d, 0xa69b8f)
    box(a - 0.03, h - 0.13, -e - 0.03, b + 0.03, h, -d + 0.03, roof, 5)
  }
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function wall(f, holes, crown) {
  const lines = [...new Set([-0.62, ...holes.flatMap(([, y, , h]) => [y, h]), crown])].sort((a, b) => a - b)
  for (let i = 1; i < lines.length; i++) {
    const y = lines[i - 1], h = lines[i], edges = [0, f.length]
    for (const [a, b, c, d] of holes) if (b <= y && d >= h) edges.push(a, c)
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      panel(f, l, y, r, h, 0, stone)
      for (let k = 0; k < 42; k++) {
        const a = 0.21 + k * 0.525, b = a + 0.525
        if (a >= y && a < h) panel(f, l, a, r, a + 0.017, 0.005, y < 5 ? reveal : trim)
        if (a < h && b > y) for (let x = k % 2 ? 0.66 : 1.4; x < r; x += 1.49) {
          if (x > l) panel(f, x, Math.max(a, y), x + 0.009, Math.min(h, b), 0.006, trim)
        }
      }
    }
  }
}

function aperture(f, [l, y, r, h]) {
  const c = (l + r) / 2, door = y === 0.51, z = door ? -0.52 : y < 2 ? -0.27 : -0.18
  const p = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], reveal, 0, [1.08, 0.86, 0.55, 0.76][i])
  }
  const frame = y < 2 ? bronze : sash
  panel(f, l, y, r, h, z, door ? 0x302b28 : y < 2 ? 0x334446 : y > 14 ? 0x74818c : 0x586472, door ? 0 : 9.375)
  const bar = (a, b, d, e) => panel(f, a, b, d, e, z + 0.025, frame)
  for (const x of [l, r - 0.08]) bar(x, y, x + 0.08, h)
  for (const a of [y, h - 0.1, h - (y < 10 ? 0.74 : 0.98)]) bar(l, a, r, a + 0.08)
  if (y < 10) bar(c - 0.04, y, c + 0.04, h - 0.72)
  if (door) for (const x of [c - 0.12, c + 0.12]) f.box(x - 0.02, 1.48, z, x + 0.02, 1.9, z + 0.09, 0xc49b5d)
  if (y < 2) return
  for (const [a, b] of [[l - 0.21, l], [r, r + 0.21]]) {
    f.box(a, y, 0, b, h + 0.2, 0.107, trim)
    f.box(a + 0.04, y, 0.1, b - 0.04, h + 0.2, 0.14, cap)
  }
  f.box(l - 0.21, h, 0, r + 0.21, h + 0.19, 0.12, trim)
  if (y > 15) return
  f.box(l - 0.36, y - 0.15, 0, r + 0.36, y, 0.26, cap)
  for (const x of [l - 0.2, r + 0.2]) {
    const a = y > 10 ? y - 0.44 : h + 0.18
    f.box(x - 0.11, a, 0, x + 0.11, a + 0.31, 0.23, trim)
    f.box(x - 0.14, a + 0.22, 0, x + 0.14, a + 0.33, 0.28, cap)
  }
}

function medallion(f, x, y, r, z, color) {
  for (let j = 0; j < 12; j++) {
    const p = i => [x + r * Math.cos(i * Math.PI / 6), y + 1.26 * r * Math.sin(i * Math.PI / 6), z]
    f.face([[x, y, z], p(j), p(j + 1)], color)
  }
}

function pediment(f, c, bow) {
  f.box(c - 1.09, 9.36, 0, c + 1.09, 9.92, 0.17, trim)
  f.box(c - 1.4, 9.86, 0, c + 1.4, 10.07, 0.38, cap)
  f.box(c - 1.47, 10.07, 0, c + 1.47, 10.17, 0.47, reveal)
  const n = bow ? 14 : 2
  function point(i, dy, z) {
    const t = (2 * i) / n - 1
    return [c + 1.46 * t, 10.19 + dy + 0.56 * (1 - (bow ? t * t : Math.abs(t))), z]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i, 0, 0.21), b = point(i + 1, 0, 0.21)
    f.face([[a[0], 10.14, 0.21], [b[0], 10.14, 0.21], b, a], reveal)
    for (const [dy, z, h, d, color] of [[0, 0.21, 0.04, 0.4, trim], [0.04, 0.4, 0.16, 0.4, cap],
      [0.16, 0.4, 0.16, 0, stone]]) {
      f.face([point(i, dy, z), point(i + 1, dy, z), point(i + 1, h, d), point(i, h, d)], color)
    }
  }
}

function rail(f, a, b, z, n) {
  f.box(a, 5.35, 0, b, 5.59, z, trim)
  f.box(a, 6.06, 0, b, 6.17, z + 0.04, cap)
  for (const x of [a, b - 0.23]) f.box(x, 5.59, 0, x + 0.23, 6.23, z, stone)
  for (let i = 0; i < n; i++) {
    const x = a + 0.23 + (b - a - 0.46) * (i + 0.5) / n
    for (const [y, h, w] of [[5.59, 5.68, 0.083], [5.68, 5.87, 0.062], [5.87, 5.98, 0.037], [5.98, 6.06, 0.077]]) {
      f.box(x - w, y, z - 0.16, x + w, h, z - 0.025, stone)
    }
  }
}

function portico(f) {
  for (let i = 0; i < 3; i++) f.box(4.97, -0.04, -0.48, 7.35, 0.17 * (i + 1), 0.81 - 0.3 * i, trim)
  for (const c of [4.66, 7.66]) {
    f.box(c - 0.32, -0.36, 0, c + 0.32, 0.74, 0.71, trim)
    f.box(c - 0.34, 0.74, 0, c + 0.34, 0.87, 0.73, cap)
    for (let i = 0; i < 12; i++) {
      const p = (j, y, r) => [c + r * Math.cos(j * Math.PI / 6), y, 0.36 + r * Math.sin(j * Math.PI / 6)]
      f.face([p(i, 0.87, 0.26), p(i + 1, 0.87, 0.26), p(i + 1, 4.08, 0.22), p(i, 4.08, 0.22)], cap, 0,
        0.86 + 0.15 * Math.cos((i + 0.5) * Math.PI / 6))
    }
    f.box(c - 0.27, 4.08, 0, c + 0.27, 4.24, 0.66, trim)
    f.box(c - 0.34, 4.24, 0, c + 0.34, 4.36, 0.73, cap)
  }
  f.box(4.1, 4.36, 0, 8.22, 4.55, 0.75, trim)
  f.box(4.18, 4.55, 0, 8.14, 5.14, 0.62, stone)
  f.box(4.05, 5.14, 0, 8.27, 5.35, 0.84, cap)
  medallion(f, 6.16, 4.14, 0.22, 0.17, trim)
  medallion(f, 6.16, 4.14, 0.15, 0.19, bronze)
  rail(f, 4.19, 8.13, 0.78, 10)
  for (const x of [2.91, 9.67]) rail(f, x - 1.08, x + 1.08, 0.33, 6)
}

function cornice(f) {
  const w = f.length
  for (const [a, b, d, color] of [[0.1, 0.32, 0.11, trim], [4.42, 4.56, 0.13, cap], [4.92, 5.09, 0.25, cap],
    [15.04, 15.17, 0.18, cap], [15.17, 15.55, 0.12, trim], [15.55, 15.7, 0.24, reveal], [15.7, 15.87, 0.34, cap],
    [18.52, 18.7, 0.2, trim], [18.7, 18.81, 0.31, cap], [18.81, 19.83, 0.11, reveal], [19.83, 20.05, 0.76, trim],
    [20.05, 20.36, 0.86, cap], [20.36, 20.98, 0.58, trim], [20.98, 21.17, 0.77, cap], [21.17, 21.59, 0.38, stone]]) {
    f.box(0, a, 0, w, b, d, color)
  }
  for (let i = 0; i < 16; i++) {
    const c = w * (i + 0.5) / 16
    f.box(c - 0.13, 18.89, 0.1, c + 0.13, 19.78, 0.39, stone)
    f.box(c - 0.16, 19.48, 0.38, c + 0.16, 19.79, 0.63, trim)
    f.box(c - 0.2, 19.73, 0.11, c + 0.2, 19.83, 0.7, cap)
  }
  for (let y = 6.21; y < 18.45; y += 0.52) {
    for (const x of [0, w - 0.72]) f.box(x, y, 0, x + 0.72, y + 0.49, 0.069, stone)
  }
  for (const c of [4.68, 8.06]) {
    panel(f, c - 0.41, 15.96, c + 0.41, 17.64, 0.02, reveal)
    panel(f, c - 0.37, 15.99, c + 0.37, 17.55, 0.03, stone)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  const holes = [[0.65, 0.61, 3.76, 3.91], [5.08, 0.51, 7.24, 3.91], [8.31, 0.61, 11.55, 3.91]]
  for (const c of [2.91, 6.29, 9.67]) holes.push([c - 0.73, 6.01, c + 0.73, 9.14])
  for (const c of [2.91, 6.31, 9.73]) holes.push([c - 0.63, 11.63, c + 0.63, 13.93])
  for (const c of [2.98, 6.36, 9.74]) holes.push([c - 0.63, 15.87, c + 0.63, 17.65])
  wall(f, holes, fit.crown)
  for (const hole of holes) aperture(f, hole)
  for (const c of [2.91, 6.29, 9.67]) pediment(f, c, c === 6.29)
  for (const c of [2.91, 6.31, 9.73]) {
    f.box(c - 0.88, 14.12, 0, c + 0.88, 14.49, 0.16, trim)
    f.box(c - 1.03, 14.49, 0, c + 1.03, 14.68, 0.35, cap)
    medallion(f, c, 14.2, 0.25, 0.23, reveal)
    medallion(f, c, 14.2, 0.2, 0.25, cap)
  }
  portico(f)
  cornice(f)
}
