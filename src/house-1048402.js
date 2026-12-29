import earcut from 'earcut'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'

const brick = 0x9f6a5c, jamb = 0x573d37, stone = 0xc2957d, iron = 0x2f2e31
const green = 0x24514e, rim = 0xe2d9c4
const grade = -0.68
const sills = [0.24, 2.85, 5.95, 8.83, 11.71, 14.59, 17.47, 20.35, 23.23, 26.11, 28.99, 31.87]

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

function light(f, [l, y, r, t, type, row, vent]) {
  const { face } = f, w = r - l
  const edges = [[l, y], [r, y], [r, t], [l, t]]
  for (let i = 0; i < 4; i++) {
    const a = edges[i], b = edges[(i + 1) % 4]
    face([[...a, 0], [...b, 0], [...b, -0.18], [...a, -0.18]], jamb, 0, i === 0 ? 1.3 : 0.83)
  }
  panel(f, l, y, r, t, -0.18, iron)
  const bars = type === 'triple' ? [0, 0.25, 0.75, 1] : type === 'single' ? [0, 1] : [0, 0.5, 1]
  const glass = row <= 2 ? 0x394552 : type === 'corner' ? 0x88a7be : 0x657885
  for (let i = 1; i < bars.length; i++) {
    const a = l + w * bars[i - 1] + 0.045, b = l + w * bars[i] - 0.045
    panel(f, a, y + 0.06, b, t - 0.06, -0.163, glass, 9.375)
  }
  if (type !== 'corner') {
    const mid = (y + t) / 2
    panel(f, l, mid - 0.032, r, mid + 0.032, -0.127, iron)
  }
  face([[l, y, -0.18], [r, y, -0.18], [r, y, 0.09], [l, y, 0.09]], stone)
  panel(f, l, y - 0.064, r, y, 0.09, stone)
  if (row === 1 && type === 'pair') {
    for (const x of [l, (l + r) / 2, r]) f.box(x - 0.058, y, -0.09, x + 0.058, t + 0.08, 0.063, stone)
    panel(f, l - 0.12, t, r + 0.12, t + 0.21, 0.016, stone)
    panel(f, l + 0.16, t + 0.28, r - 0.16, t + 0.59, 0.015, 0x783831)
  }
  if (row === 0) {
    for (let x = l + 0.12; x < r; x += 0.13) panel(f, x, y, x + 0.023, t, -0.083, iron)
  }
  if (vent) {
    f.box(l + 0.07, y, -0.14, l + 0.74, y + 0.38, 0.23, 0xbdb7ae)
    panel(f, l + 0.12, y + 0.05, l + 0.63, y + 0.32, 0.238, 0x53585c)
  }
}

// Cut each aperture out of the same bond plane; no shader windows beneath.
function elevation(batch, a, b, low, high, columns) {
  const f = rowFrame(batch, a, b, grade)
  const code = wallPlan(f.length, high, 1, f.length, 10, 0, 'blank').code
  const holes = []
  for (const [x, w, type, vents = []] of columns) {
    for (const [row, y] of sills.entries()) {
      const t = y + ([1.88, 2.15, 1.86][row] ?? 1.69)
      if (y < low || t >= high || (type === 'corner' && row === 0)) continue
      const kind = row < 2 && type === 'triple' ? 'pair' : type
      const hole = [x - w / 2, y, x + w / 2, t, kind, row, vents.includes(row)]
      holes.push(hole)
      light(f, hole)
    }
  }
  function point(x, y) {
    const at = i => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return batch.vertex(at(0), grade + y, at(1), brick, 3, code, x / 2.39)
  }
  const levels = [...new Set([low, high, ...holes.flatMap(v => [v[1], v[3]])])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], t = levels[i]
    const edges = [0, f.length]
    for (const [l, bottom, r, top] of holes) if (bottom <= y && top >= t) edges.push(l, r)
    edges.sort((a, b) => a - b)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      batch.quad(point(l, y), point(r, y), point(r, t), point(l, t))
    }
  }
}

function canopy(f) {
  const { face, box } = f
  // Long dark green vault from the doorway, with a pale welt at the lip.
  const x = 21.82, front = 1.62
  const p = (i, y, z) => [x + 1.18 * Math.cos(i * Math.PI / 16), y + 0.64 * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 16; i++) {
    face([p(i, 2.63, -9.28), p(i + 1, 2.63, -9.28), p(i + 1, 2.63, front), p(i, 2.63, front)], green, 0,
      0.65 + 0.4 * Math.sin(i * Math.PI / 16))
    face([p(i, 2.63, front), p(i + 1, 2.63, front), p(i + 1, 2.43, front), p(i, 2.43, front)], green)
    face([p(i, 2.43, front), p(i + 1, 2.43, front), p(i + 1, 2.4, front), p(i, 2.4, front)], rim)
  }
  lettering(f, '152', x, 3.11, front + 0.015, 0.29, 0.109, rim, 1, 0)
  for (const j of [x - 1.18, x + 1.18]) {
    box(j - 0.036, 2.43, -9.27, j + 0.036, 2.63, front, green)
    box(j - 0.04, 2.4, -9.27, j + 0.04, 2.43, front, rim)
    for (const d of [-4.7, 1.26]) box(j - 0.034, -0.42, d - 0.034, j + 0.034, 2.46, d + 0.034, iron)
  }
  box(x - 1.5, -0.43, -9.26, x + 1.5, 0.05, 1.39, 0x98877c)
  box(x - 1.38, 0.05, -9.34, x + 1.38, 2.62, -8.79, jamb)
  for (const sign of [-1, 1]) {
    const j = x + sign * 0.49
    box(j - 0.48, 0.05, -8.81, j + 0.48, 2.35, -8.75, 0xc7b69e)
    panel(f, j - 0.39, 0.23, j + 0.39, 2.21, -8.735, 0x324044, 9.375)
    box(j - sign * 0.32 - 0.02, 0.85, -8.74, j - sign * 0.32 + 0.02, 1.29, -8.65, iron)
  }
  box(x + 1.44, 1.2, -9.26, x + 1.69, 1.83, -8.86, 0xffc775)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], grade)
  const { length, face, box } = f
  const [a, b] = spec.ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.cos(angle), v = Math.sin(angle)
  // x right, d into lot. Only the roof changes the upper plan.
  const grid = ([x, d]) => [a[0] + (u * x + v * d) * 4096 / TILE, a[1] + (v * x - u * d) * 4096 / TILE]
  const footprint = spec.ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((x - a[0]) * v - (z - a[1]) * u) * TILE / 4096,
  ])
  const triples = [[8.56, 2.28, 'triple', [3, 4, 5, 8]], [12.49, 2.34, 'triple', [6]]]
  function tier(plan, low, top, height, windows) {
    const at = (i, y) => [plan[i][0], y, -plan[i][1]]
    const roof = earcut(plan.flat())
    for (let i = 0; i < roof.length; i += 3)
      face(roof.slice(i, i + 3).map(j => at(j, height)), 0x817878, 5)
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      const cols = windows[i]
      if (cols) elevation(batch, grid(plan[i]), grid(plan[j]), low, top, cols)
      else face([at(i, low), at(j, low), at(j, top), at(i, top)], brick, 0, 0.85)
      if (top > height) {
        const e = rowFrame(batch, grid(plan[i]), grid(plan[j]), grade)
        e.box(0, top - 0.125, -0.16, e.length, top, 0.086, stone)
      }
    }
  }
  const wing = [[1.52, 0.93, 'single'], [2.87, 0.93, 'single', [4]], [4.55, 0.93, 'single', [5, 8]],
    [5.9, 0.93, 'single'], ...triples, [length - 0.76, 1.48, 'corner']]
  // The photo stops midway across the west wing. Repeat the east grouping
  // there, taking the wider span from the map rather than duplicating the lot.
  const west = [[0.76, 1.48, 'corner'], [4.19, 2.34, 'triple'], [8.23, 2.28, 'triple'],
    ...[11.74, 13.35, 15.2, 16.81, 18.64, 20.03].map(x => [x, 0.93, 'single'])]
  tier(footprint, -0.54, 28.16, 27.46, {
    0: wing, 1: [[0.74, 1.43, 'corner']], 3: [[1.59, 1, 'single'], [4.33, 0.96, 'single']],
    4: [[1.31, 1.38, 'pair', [4, 6, 8]], [3.97, 1.38, 'pair']],
    5: [[1.41, 0.96, 'single'], [4.29, 1, 'single'], [7.94, 1.45, 'corner']], 6: west,
  })
  const shoulder = [[6.61, 0.26], [15.14, 0.26], [15.14, 0.98], [16.7, 0.98], [16.7, 3.31],
    [18.88, 3.35], [19.2, 9.24], [24.48, 9.09], [24.63, 3.28], [26.83, 3.28], [26.83, 0.67],
    [36.9, 0.58], [36.9, 1.98], [41.75, 1.98], [41.75, 23.28], [4.05, 23.28], [4.05, 2], [6.61, 2]]
  tier(shoulder, 27.46, 33.98, 33.31, {
    0: [[1.95, 2.28, 'triple'], [5.88, 2.34, 'triple']], 6: [[1.32, 1.38, 'pair'], [3.95, 1.38, 'pair']],
    10: [[2.06, 2.34, 'triple'], [6.1, 2.28, 'triple']],
  })
  tier([[7.6, 1.57], [15.8, 1.57], [15.8, 4.02], [18.4, 4.02], [18.4, 9.37], [26.2, 9.37],
    [26.2, 4.02], [28.05, 4.02], [28.05, 1.57], [36.04, 1.57], [36.04, 3.58], [40.9, 3.58],
    [40.9, 20.42], [4.75, 20.42], [4.75, 3.58], [7.6, 3.58]], 33.31, 37.85, 36.73, {})
  box(20.18, 36.69, -16.98, 25.9, 42.01, -11.87, 0x88746a)
  box(21.2, 36.69, -20.04, 24.14, 45.06, -16.95, 0x76665f)
  // Light discs between the second-row frames, panel below the corner turn.
  for (const x of [6.62, 10.53, 14.41]) {
    for (let i = 0; i < 12; i++) {
      const edge = (j, r, d) => [x + r * Math.sin(j * Math.PI / 6), 6.79 + r * Math.cos(j * Math.PI / 6), d]
      face([[x, 6.79, 0.125], edge(i, 0.155, 0.125), edge(i + 1, 0.155, 0.125)], rim)
      face([edge(i, 0.155, 0.125), edge(i + 1, 0.155, 0.125), edge(i + 1, 0.22, 0), edge(i, 0.22, 0)], iron)
    }
  }
  box(15.39, 1.29, -0.06, 16.3, 2.21, 0.072, jamb)
  box(15.47, 1.36, -0.06, 16.22, 2.13, 0.085, stone)
  canopy(f)
}
