import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0xb37d63, stone = 0xd4bfa1, trim = 0xc4a683, joint = 0x976e57
const iron = 0x3c3330, glass = 0x526277, cornice = 0x725745

function panel({ face }, l, b, r, t, d, color, kind = 0) {
  face([[l, b, d], [r, b, d], [r, t, d], [l, t, d]], color, kind)
}

function opening(f, x, l, r, low, high, y, h, tier, door) {
  const { face, box } = f
  const a = x - (door ? 1.02 : 0.56), b = 2 * x - a
  const material = tier < 2 ? stone : brick
  panel(f, l, low, a, high, 0, material)
  panel(f, b, low, r, high, 0, material)
  panel(f, a, low, b, y, 0, material)
  panel(f, a, h, b, high, 0, material)
  for (const u of [a, b]) face([[u, y, 0], [u, h, 0], [u, h, -0.24], [u, y, -0.24]], joint)
  for (const v of [y, h]) face([[a, v, 0], [b, v, 0], [b, v, -0.24], [a, v, -0.24]], joint)
  panel(f, a, y, b, h, -0.24, iron)
  panel(f, a + 0.084, y + 0.09, b - 0.084, h - 0.09, -0.23, glass, 9.375)
  if (door) return
  box(a, (y + h) / 2 - 0.035, -0.235, b, (y + h) / 2 + 0.035, -0.155, iron)
  box(a - 0.084, y - 0.122, -0.16, b + 0.084, y, 0.145, trim)
  box(a - 0.088, h, -0.028, b + 0.088, h + 0.155, 0.094, tier < 2 ? trim : joint)
  if (tier < 7) {
    face([[x - 0.11, h - 0.05, 0.105], [x + 0.11, h - 0.05, 0.105],
      [x + 0.18, h + 0.43, 0.154], [x - 0.18, h + 0.43, 0.154]], cornice)
    box(x - 0.19, h + 0.37, -0.01, x + 0.19, h + 0.44, 0.18, trim)
  }
}

function entry({ box }, x) {
  for (let i = 0; i < 5; i++) box(x - 1.44, -0.1, 0, x + 1.44, 0.8 - i * 0.16, 0.68 + 0.28 * i, trim)
  box(x - 1.1, 0.55, -0.26, x + 1.1, 0.8, 0.16, stone)
  box(x - 0.07, 0.8, -0.24, x + 0.07, 3.52, -0.11, iron)
  box(x - 1.02, 3, -0.236, x + 1.02, 3.15, -0.08, iron)
  for (const side of [-1, 1]) {
    const c = x + side * 1.32
    box(c - 0.245, 0, -0.05, c + 0.245, 3.58, 0.285, stone)
    for (const y of [0.74, 3.31]) box(c - 0.29, y, 0, c + 0.29, y + 0.24, 0.354, trim)
    const u = x + side * 0.53
    box(u - 0.46, 0.79, -0.237, u + 0.46, 1.48, -0.122, iron)
    const v = x + side * 0.13
    box(v - 0.025, 1.63, -0.24, v + 0.025, 1.98, -0.052, 0xc3995c)
  }
  box(x - 1.57, 3.53, -0.08, x + 1.57, 3.86, 0.42, joint)
  box(x - 1.72, 3.86, -0.11, x + 1.72, 4.03, 0.59, stone)
}

// Normalized along the individual returns in the upper plan, not mirrored:
// the west court runs about three metres farther toward the rear.
const returns = new Map([
  [2, [0.28, 0.75]], [3, [0.15, 0.37, 0.69, 0.88]], [4, [0.22, 0.72]],
  [6, [0.08, 0.16, 0.27, 0.36, 0.54, 0.62, 0.78, 0.87]],
  [8, [0.5, 0.83]], [9, [0.11, 0.32, 0.51, 0.75, 0.92]], [10, [0.22, 0.72]],
])

function courts(batch, ring, { tiers, roof }, f) {
  const [front, center, rear] = roof.map(row => row[1])
  const top = [front, front, front, center, rear, rear, rear, rear, rear, center, front, front]
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    panel(side, 0, -0.56, side.length, top[i], 0, 0xa6735a)
    for (const t of returns.get(i) ?? []) {
      const x = t * side.length, r = i === 8 ? 0.36 : 0.48
      for (const [y, h] of tiers.slice(1)) {
        panel(side, x - r, y, x + r, h, 0.022, iron)
        panel(side, x - r + 0.07, y + 0.09, x + r - 0.07, h - 0.09, 0.038, glass, 9.375)
        panel(side, x - r, (y + h) / 2, x + r, (y + h) / 2 + 0.065, 0.055, iron)
      }
    }
  }
  const [[a, b], [c, d]] = ring, k = (TILE / 4096) ** 2 / f.length
  const at = (i, y) => {
    const [x, z] = ring[i]
    return [((x - a) * (c - a) + (z - b) * (d - b)) * k, y, ((z - b) * (c - a) - (x - a) * (d - b)) * k]
  }
  for (const [height, corners] of [[front, [0, 1, 2, 3]], [front, [0, 3, 10, 11]],
    [center, [10, 3, 4, 9]], [rear, [9, 4, 5, 6]], [rear, [9, 6, 7, 8]]]) {
    f.face(corners.map(i => at(i, height)), 0x716b63, 5)
  }
  for (const [l, r, h] of [[10, 3, front], [9, 4, rear]]) {
    f.face([at(l, center), at(r, center), at(r, h), at(l, h)], joint)
  }
  f.box(6.08, center - 0.1, -20.36, 14.9, roof[4][1], -18.08, 0x827161, 5)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length: w } = f
  courts(batch, ring, fit, f)
  const { axes, tiers, roof } = fit
  const edges = [-0.56, 4.12, 7.32, 10.58, 13.81, 17.06, 20.26, 23.56, roof[0][1]]
  tiers.forEach(([y, h], i) => {
    const line = i ? axes : [...axes.slice(0, 3), w / 2, ...axes.slice(5)]
    line.forEach((x, j) => {
      const door = !i && j === 3
      opening(f, x, j ? (x + line[j - 1]) / 2 : 0, j + 1 < line.length ? (x + line[j + 1]) / 2 : w,
        edges[i], edges[i + 1], door ? 0.8 : y, door ? 3.53 : h, i, door)
    })
  })
  for (let i = 0; i < 16; i++) {
    const y = i * 0.45
    for (const x of [0, w - 1.28]) box(x, y, -0.02, x + 1.28, y + 0.42, i % 2 ? 0.038 : 0.073, trim)
  }
  entry(f, w / 2)
  for (const [y, h, z, color] of [[0.13, 0.72, 0.14, joint], [3.86, 4.12, 0.11, trim],
    [7.08, 7.34, 0.18, joint], [7.34, 7.52, 0.33, stone], [23.42, 23.67, 0.27, trim],
    [26.48, 27.25, 0.16, joint], [27.25, 27.49, 0.63, cornice], [27.49, 27.69, 0.76, trim],
    [27.69, 28.44, 0.29, brick], [28.44, roof[5][1], 0.42, cornice]]) {
    box(0, y, -0.39, w, h, z, color)
  }
  for (let i = 0; i < 32; i++) {
    const x = (i + 0.5) * w / 32
    box(x - 0.112, 26.55, 0.06, x + 0.112, 27.26, 0.41, cornice)
    box(x - 0.148, 26.94, 0.09, x + 0.148, 27.27, 0.56, trim)
  }
  for (let i = 0; i < 10; i++) {
    const x = 0.5 + i * (w - 1) / 9
    box(x - 0.14, 28.6, -0.25, x + 0.14, 28.94, 0.15, cornice)
  }
}
