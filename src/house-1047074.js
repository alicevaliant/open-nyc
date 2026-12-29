import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

// 92nd Street, then Park Avenue, each read from left to right.
// [metres from corner, number of vertical lights]
const street = [[2.25, 2], [5.7, 1], [7.84, 1], [11.46, 3], [16.88, 3], [22.2, 3],
  [27.35, 3], [32.33, 3], [35.61, 1], [37.26, 1], [41.25, 2]]
const avenue = [[3.1, 2], [7.71, 3], [11.43, 1], [13, 1], [15.14, 1], [17.31, 1],
  [19.46, 1], [20.97, 1], [24.02, 3], [28.91, 2]]
const stone = 0xe0d2bc, ashlar = 0xc5b6a1, buff = 0xd6bd9d, ledge = 0xf2e4cd
const lintel = 0x92816d, iron = 0x28282b, grade = -0.68
const scale = 48.14 / 47.3

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function windowBay(f, l, b, r, h, lights, upper, pane, vent) {
  const rim = [[l, b], [r, b], [r, h], [l, h]]
  for (let j = 0; j < 4; j++) {
    const a = rim[j], c = rim[(j + 1) % 4]
    f.face([[...a, 0], [...c, 0], [...c, -0.24], [...a, -0.24]], lintel, 0, [1.15, 0.85, 0.59, 0.93][j])
  }
  panel(f, l, b, r, h, -0.24, iron)
  panel(f, l + 0.064, b + 0.082, r - 0.064, h - 0.08, -0.22, pane, 9.375)
  const transom = b + 0.51 * (h - b)
  panel(f, l, transom, r, transom + 0.087, -0.123, iron)
  for (let j = 1; j < lights; j++) {
    const x = l + (r - l) * (lights === 3 ? (j === 1 ? 0.257 : 0.743) : 0.5)
    panel(f, x - 0.053, b, x + 0.053, h, -0.114, iron)
  }
  if (upper) {
    panel(f, l - 0.06, b - 0.114, r + 0.06, b, 0.069, ashlar)
    if (vent) {
      const x = (l + r) / 2
      panel(f, x - 0.396, b - 0.462, x + 0.396, b - 0.142, 0.036, 0x53473c)
      panel(f, x - 0.353, b - 0.326, x + 0.353, b - 0.295, 0.054, lintel)
    }
  }
}

function elevation(f, axes) {
  const { length: w, box } = f
  // Temporary staging hid the sidewalk level. Above that, openings on both faces.
  let bottom = 3.71
  for (let i = 0; i < 13; i++) {
    const center = scale * (i === 0 ? 5.04 : i === 1 ? 8.22 : 11.67 + (i - 2) * 3.21)
    const b = center - 1.042, h = center + 1.042
    const color = i < 2 ? ashlar : i < 11 ? buff : stone
    panel(f, 0, bottom, w, b, 0, color, 0.25)
    let prev = 0
    for (const [j, [x, lights]] of axes.entries()) {
      const half = [0, 0.488, 1.046, 1.342][lights]
      panel(f, prev, b, x - half, h, 0, color, 0.25)
      const glass = [0x40505c, 0x485966, 0x354550, 0x516474][(i * 3 + j) % 4]
      const vent = axes === avenue && (lights > 1 || j === 3 || j === 6) && i > 2 && i < 11
      windowBay(f, x - half, b, x + half, h, lights, i > 1, glass, vent)
      prev = x + half
    }
    panel(f, prev, b, w, h, 0, color, 0.25)
    bottom = h
  }
  panel(f, 0, bottom, w, 47.19, 0, stone)
  // Framed end bays and two returns of the broad projecting string courses.
  const frames = axes === street ? [0.68, 3.91, w - 4.1, w - 0.64] : [0.78, 5.43, w - 4.39, w - 0.52]
  for (const x of frames) {
    for (const [y, h] of [[3.72, 9.92], [39.96, 46.74]]) {
      box(x - 0.36, y, -0.044, x + 0.36, h, 0.106, stone)
      box(x - 0.41, h - 0.39, -0.026, x + 0.41, h, 0.176, ledge)
      for (const s of [-1, 1]) panel(f, x + s * 0.195 - 0.023, y + 0.08, x + s * 0.195 + 0.023, h - 0.44, 0.113, ashlar)
    }
    for (let i = 0; i < 3; i++) box(x - 0.32, 38.16 + i * 0.325, -0.046, x + 0.32, 38.45 + i * 0.325, 0.1, stone)
  }
  for (const [y, h, depth, color] of [[9.94, 10.09, 0.133, stone], [10.09, 10.39, 0.185, ashlar],
    [10.39, 10.53, 0.29, lintel], [10.53, 10.68, 0.37, iron], [39.16, 39.32, 0.19, lintel],
    [39.32, 39.87, 0.21, stone], [39.87, 40.02, 0.31, ledge], [46.65, 46.79, 0.21, ledge],
    [46.79, 47.23, 0.17, stone], [47.23, 47.46, 0.43, lintel], [47.46, 47.78, 0.57, ledge],
    [47.78, 48.14, 0.66, ashlar]]) {
    const extra = axes === street ? 0 : 0.009
    box(-depth, y + extra, -0.37, w + depth, h + extra, depth, color)
  }
  // Short upper rails over the outside pairs only.
  for (const x of [axes[0][0], axes.at(-1)[0]]) {
    box(x - 1.41, 39.92, 0.11, x + 1.41, 40.04, 0.42, stone)
    box(x - 1.4, 40.61, 0.296, x + 1.4, 40.68, 0.368, iron)
    for (let i = 0; i <= 14; i++) {
      const a = x - 1.36 + 2.72 * i / 14
      panel(f, a - 0.019, 40.04, a + 0.019, 40.63, 0.334, iron)
    }
  }
}

function shell(batch, f, ring, fit) {
  const { terraceWest, terraceEast, main, west, east, westBlock, eastBlock, tower } = fit
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit])
  const terrace = (x) => terraceWest + (terraceEast - terraceWest) * Math.max(0, Math.min(1, (x - 13) / 14))
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const dx = (ring[i][0] - ring[j][0]) * unit, dz = (ring[i][1] - ring[j][1]) * unit
    const len = Math.hypot(dx, dz), sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const p = wallPlan(len, 50, 1, i < 2 ? 12 : 0, 14, 1926, 'lobby', 'apartment')
    const vertex = (k, y, t) => batch.vertex(ring[k][0] * unit, y, ring[k][1] * unit, 0xe8ddc5,
      4 + light * (0.75 + 0.25 * (y + 2) / 52), p.code, t)
    const top = (k) => grade + (i < 2 ? 3.71 : terrace(plan[k][0]))
    batch.quad(vertex(j, -2, p.left), vertex(i, -2, p.left + p.bays),
      vertex(i, top(i), p.left + p.bays), vertex(j, top(j), p.left))
  }
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) {
    const points = tris.slice(i, i + 3).map(j => [plan[j][0], terrace(plan[j][0]), plan[j][1]])
    f.face(points, 0x948b7c, 5)
  }
  // Three broad fields step back from the cornice. Keep the deep rear court open.
  const slab = (l, r, d, back, h, color) => f.box(l, 46.94, -back, r, h, -d, color)
  slab(4.18, 39.95, 3.74, 13.88, main, ashlar)
  slab(5.53, 16.83, 13.88, 23.69, west, ashlar)
  slab(28.06, 39.94, 13.88, 23.85, east, ashlar)
  slab(17.72, 24.58, 1.13, 3.74, 49.72, ashlar)
  slab(10.12, 13.64, 11.91, 14.23, westBlock, lintel)
  slab(32.09, 34.15, 10.82, 19.27, eastBlock, lintel)
  // Sparse high cluster above the narrow projection. Shape and use unknown.
  slab(25.16, 27.49, 24.93, 28.16, tower, 0xa49483)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], grade)
  shell(batch, front, ring, fit)
  elevation(front, street)
  elevation(rowFrame(batch, ring[1], ring[2], grade), avenue)
}
