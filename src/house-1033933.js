import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0xd0b38f, ashlar = 0xc7b9a3, stone = 0xe0d3bb, shade = 0x998574
const steel = 0x3a3833, pane = 0x53616c, tar = 0x807973

function plan(f, ring) {
  const [a, b] = ring, scale = (TILE / 4096) ** 2 / f.length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  return ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
}

function volume(f, outline, floor, roof, color) {
  const indices = earcut(outline.flat())
  const cap = outline.map(([x, d]) => [x, roof, -d])
  for (let i = 0; i < indices.length; i += 3) {
    f.face([cap[indices[i]], cap[indices[i + 1]], cap[indices[i + 2]]], tar, 5)
  }
  for (let i = 0; i < cap.length; i++) {
    const a = cap[i], b = cap[(i + 1) % cap.length]
    f.face([[a[0], floor, a[2]], [b[0], floor, b[2]], b, a], color)
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const p = plan(f, ring)
  riverside(f, p)
  terraces(f)
}

// The map cuts short chords through the inner corners. Window mullions turn
// continuously around those shoulders, from wing front to courtyard return.
function arc(a, b, north) {
  return Array.from({ length: 7 }, (_, i) => {
    const t = i * Math.PI / 12
    const u = north ? Math.sin(t) : 1 - Math.cos(t)
    const v = north ? 1 - Math.cos(t) : Math.sin(t)
    return [a[0] + u * (b[0] - a[0]), a[1] + v * (b[1] - a[1])]
  })
}

function strip({ face }, a, b) {
  const dx = b[0] - a[0], dd = b[1] - a[1], length = Math.hypot(dx, dd)
  const p = (s, h, z) => [a[0] + (s * dx + z * dd) / length, h, -a[1] + (z * dx - s * dd) / length]
  function panel(l, r, y, h, z, color, kind = 0) {
    face([p(l, y, z), p(r, y, z), p(r, h, z), p(l, h, z)], color, kind)
  }
  function band(y, h, z, color) {
    panel(0, length, y, h, z, color)
    face([p(0, y, 0), p(length, y, 0), p(length, y, z), p(0, y, z)], shade)
    face([p(0, h, 0), p(length, h, 0), p(length, h, z), p(0, h, z)], color)
  }
  function edges(l, r, y, h) {
    for (const x of [l, r]) {
      face([p(x, y, 0), p(x, h, 0), p(x, h, 0.07), p(x, y, 0.07)], steel)
    }
    face([p(l, y, 0), p(r, y, 0), p(r, y, 0.13), p(l, y, 0.13)], shade)
    face([p(l, h, 0), p(r, h, 0), p(r, h, 0.07), p(l, h, 0.07)], steel)
  }
  return { panel, band, edges, length }
}

function base(s, grooves = true) {
  const { length: w, panel, band } = s
  panel(0, w, -0.38, 7.24, 0.016, ashlar)
  if (grooves) {
    for (let j = 1; j <= 13; j++) panel(0, w, j * 0.53, j * 0.53 + 0.035, 0.034, shade)
  }
  band(0.08, 0.37, 0.09, shade)
  band(3.89, 4.12, 0.092, stone)
  band(7.08, 7.32, 0.13, stone)
}

function light(s, x, width, y, h, divisions, tint) {
  const { panel } = s, l = x - width / 2, r = x + width / 2
  s.edges(l, r, y, h)
  panel(l, r, y, h, 0.056, steel)
  panel(l + 0.078, r - 0.078, y + 0.082, h - 0.083, 0.072, tint, 9.375)
  panel(l, r, h - 0.41, h - 0.35, 0.1, steel)
  for (let j = 1; j < divisions; j++) {
    const t = l + width * j / divisions
    panel(t - 0.037, t + 0.037, y + 0.05, h - 0.06, 0.105, steel)
  }
  panel(l - 0.045, r + 0.045, y - 0.116, y, 0.115, shade)
}

function levels(i) {
  const center = i === 0 ? 2.22 : 5.74 + (i - 1) * 3.2
  const radius = i === 0 ? 1.07 : 0.86
  return [center - radius, center + radius]
}

function windows(s, bays, count = 16, first = 0) {
  for (let i = first; i < count; i++) {
    for (const [x, width, n] of bays) {
      light(s, x, width, ...levels(i), n, i % 4 === 1 ? 0x475463 : pane)
    }
  }
}

function corner(f, points) {
  for (let k = 0; k < 6; k++) {
    const s = strip(f, points[k], points[k + 1]), { length: w, panel } = s
    base(s)
    s.band(51.55, 51.88, 0.11, stone)
    if (k === 0 || k === 5) continue
    for (let i = 0; i < 16; i++) {
      const [y, h] = levels(i)
      panel(-0.025, w + 0.025, y, h, 0.059, steel)
      panel(0.032, w - 0.032, y + 0.064, h - 0.06, 0.078, 0x607382, 9.375)
      panel(-0.01, w + 0.01, h - 0.42, h - 0.35, 0.091, steel)
      panel(-0.02, w + 0.02, y - 0.103, y, 0.097, shade)
    }
  }
}

function riverside(f, p) {
  const north = arc(p[1], p[5], true), south = arc(p[8], p[11], false)
  const perimeter = [p[0], ...north, p[6], p[7], ...south, ...p.slice(12)]
  volume(f, perimeter, -0.55, 51.82, brick)
  corner(f, north)
  corner(f, south)
  for (const [a, b] of [[0, 1], [11, 12]]) {
    const s = strip(f, p[a], p[b])
    base(s)
    s.band(51.5, 51.91, 0.17, stone)
    // Keep the broad blank pier next to the near curve.
    const groups = a === 0
      ? [[2.48, 3.25, 4], [7.1, 2.83, 3], [11.71, 3.25, 4]]
      : [[7.1, 3.94, 4], [11.71, 3.25, 4]]
    windows(s, groups)
  }
  for (const [a, b] of [[5, 6], [7, 8]]) {
    const s = strip(f, p[a], p[b])
    base(s)
    const groups = [[2.32, 1.12, 2], [4.12, 1.24, 2], [5.65, 1.06, 2]]
    windows(s, a === 5 ? groups : groups.map(([x, w, n]) => [s.length - x, w, n]))
  }
  for (const i of [12, 13, 14, 29, 30, 31, 32, 33]) {
    const s = strip(f, p[i], p[(i + 1) % p.length])
    base(s, false)
  }
  const s = strip(f, p[6], p[7])
  base(s)
  windows(s, [[1.01, 1.45, 2], [4.08, 2.93, 4], [17.59, 2.93, 4], [20.63, 1.45, 2]])
  windows(s, [[7.11, 1.22, 2], [9.62, 1.14, 2], [12.05, 1.14, 2], [14.56, 1.22, 2]], 16, 1)
  s.panel(5.83, 15.85, 0, 3.78, 0.115, steel)
  for (let i = 0; i < 6; i++) {
    const x = 5.97 + i * 1.62
    s.panel(x, x + 1.52, 0.17, 3.59, 0.129, 0x303c40, 9.25)
    s.panel(x, x + 1.52, 2.67, 2.75, 0.165, steel)
  }
  s.band(3.71, 3.97, 0.34, stone)
}

function terraces(f) {
  // Two rising steps from the end bays. The recessed spine is almost level
  // with the inner decks; do not extend those decks into the open court.
  const lower = [[-0.46, 2.06], [14.55, 2.06], [16.85, 4.2], [16.85, 9.68],
    [39.07, 10.01], [39.07, 4.25], [41.85, 2.61], [55.13, 2.61], [56.45, 4.2],
    [56.45, 34.73], [47.36, 34.73], [47.36, 31.82], [40.65, 31.82], [40.65, 22.75],
    [37.57, 22.75], [37.25, 25.28], [19.86, 25.28], [20.02, 21.89], [15.01, 21.89],
    [15.01, 41.68], [8.03, 41.68], [8.03, 44.55], [-0.46, 44.55]]
  const upper = [[1.23, 4.5], [3.76, 4.5], [3.76, 3.41], [11.06, 3.41], [11.06, 4.5],
    [15.74, 4.5], [15.74, 9.93], [40.31, 10.28], [40.31, 5.02], [44.89, 5.02],
    [44.89, 3.87], [51.79, 3.87], [51.79, 5.02], [54.84, 5.02], [54.84, 31.72],
    [47.26, 31.72], [47.26, 28.73], [41.25, 28.73], [41.25, 22.28], [14.87, 21.6],
    [14.87, 38.8], [8.03, 38.8], [8.03, 41.84], [1.23, 41.84]]
  volume(f, lower, 51.8, 55.1, brick)
  volume(f, upper, 55.08, 58.55, brick)
  for (const [a, b] of [[lower[0], lower[1]], [lower[6], lower[7]]]) {
    const s = strip(f, a, b)
    windows(s, [[2.64, 2.54, 3], [6.84, 3.12, 4], [11, 2.54, 3]], 17, 16)
    s.band(54.92, 55.21, 0.13, stone)
  }
  for (const [a, b] of [[upper[2], upper[3]], [upper[10], upper[11]]]) {
    const s = strip(f, a, b)
    windows(s, [[1.87, 2.43, 3], [5.06, 2.43, 3]], 18, 17)
    s.band(58.41, 58.68, 0.18, stone)
  }
  for (const [a, b, i] of [[lower[3], lower[4], 16], [upper[6], upper[7], 17]]) {
    const s = strip(f, a, b)
    for (let j = 0; j < 8; j++) {
      light(s, s.length * (j + 0.5) / 8, 1.5, ...levels(i), 2, pane)
    }
  }
  const { box } = f
  for (const [x, d, rear] of [[7.17, 9.16, 10.41], [48.57, 9.78, 45.46]]) {
    box(rear - 3.33, 58.52, -20.86, rear + 3.33, 64.68, -13.07, 0xbba288)
    box(x - 4.04, 58.53, -d - 3.91, x + 4.04, 73.98, -d + 3.96, 0xc3aa87)
    box(x - 3.26, 73.96, -d - 3.04, x + 3.26, 77.18, -d + 3.04, 0xc2ab90)
    box(x - 1.42, 77.13, -d - 1.51, x + 1.42, 78.14, -d + 1.51, 0x9b8f7c)
    box(x - 0.49, 78.11, -d - 0.48, x + 0.49, 80.38, -d + 0.49, 0x8b8172)
  }
}
