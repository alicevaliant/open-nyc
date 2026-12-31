import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

// Local plan coordinates are [x, depth], depth positive behind the central galleries.
function slab({ face }, plan, y, top, color, rim = 0) {
  const cap = plan.map(([x, d]) => [x, top, -d])
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => cap[j]), roof, 5)
  }
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    const [x, d] = plan[i], [X, D] = plan[j]
    const light = 0.87 + 0.13 * (X - x) / Math.hypot(X - x, D - d)
    face([[x, y, -d], [X, y, -D], [X, top + rim, -D], [x, top + rim, -d]], color, 0, light)
  }
}

const sand = 0xd1bda4, lintel = 0xe6daca, upper = 0xc6ad8d, stone = 0xaa9983
const dark = 0x393a3d, pane = 0x516370, cyan = 0x749fa3, roof = 0x888279

// Point each gallery along its own wall, including the splayed ward ends.
function segments(batch, [a, b]) {
  const w = rowFrame(batch, a, b).length
  const point = (x, d) => [
    a[0] + ((b[0] - a[0]) * x + (b[1] - a[1]) * d) / w,
    a[1] + ((b[1] - a[1]) * x - (b[0] - a[0]) * d) / w,
  ]
  return (l, r) => rowFrame(batch, point(...l), point(...r), -0.68)
}

function screen(f, x, y, r, h, z, tint, kind = 0) {
  f.face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], tint, kind)
}

function windowBay(f, l, r, y, h, count = 3, frame = dark) {
  screen(f, l - 0.085, y - 0.06, r + 0.085, h + 0.06, 0.035, dark)
  screen(f, l, y, r, h, 0.064, pane, 9.25)
  for (let j = 1; j < count; j++) {
    const x = l + (r - l) * j / count
    screen(f, x - 0.035, y, x + 0.035, h, 0.104, frame)
  }
  screen(f, l, h - 0.78, r, h - 0.704, 0.12, dark)
  screen(f, l - 0.13, y - 0.13, r + 0.13, y - 0.021, 0.122, lintel)
}

// Broad transom lights span pairs of lower panes. The straight run ends
// in a narrower opening just before the wall changes direction.
function galleryWindow(f, l, r, y, pairs) {
  const h = y + 2.34, rail = h - 0.91
  screen(f, l - 0.1, y - 0.06, r + 0.1, h + 0.11, 0.035, dark)
  screen(f, l, y, r, rail, 0.064, pane, 9.25)
  screen(f, l, rail, r, h, 0.064, 0x718897, 9.25)
  for (let j = 1; j < 2 * pairs; j++) {
    const x = l + (r - l) * j / (2 * pairs)
    screen(f, x - 0.05, y, x + 0.05, j % 2 ? rail : h, 0.104, dark)
  }
  screen(f, l, rail - 0.066, r, rail + 0.066, 0.13, dark)
  screen(f, l - 0.13, y - 0.13, r + 0.13, y - 0.021, 0.122, lintel)
}

function balcony(f, h, reach, bays) {
  const { box, length: w } = f
  box(-0.03, h - 0.23, -0.17, w + 0.03, h, reach, sand)
  box(-0.03, h - 0.09, reach - 0.18, w + 0.03, h + 0.43, reach + 0.035, lintel)
  for (const v of [0.66, 1.02]) box(0, h + v, reach - 0.14, w, h + v + 0.078, reach - 0.06, 0xc4bba9)
  for (let j = 0; j <= bays; j++) {
    const x = w * j / bays
    screen(f, x - 0.044, h + 0.42, x + 0.044, h + 1.05, reach - 0.095, stone)
  }
}

function galleries(f, rows, count, reach, narrow = -1) {
  const w = f.length / count
  for (let j = 0; j < rows; j++) {
    const h = 9.7 + j * 4.11
    balcony(f, h, reach, count * 3)
    for (let i = 0; i < count; i++) {
      if (i === narrow) {
        const x = (i + (i === 0 ? 0.34 : 0.66)) * w
        galleryWindow(f, x - 0.98, x + 0.98, h + 0.64, 1)
      } else galleryWindow(f, (i + 0.14) * w, (i + 0.86) * w, h + 0.64, 3)
    }
  }
  // Two tiers of narrower windows show below the last slab on the east.
  for (const h of [2.18, 6.32]) {
    for (let i = 0; i < count * 2; i++) windowBay(f, (i + 0.29) * w / 2, (i + 0.72) * w / 2, h, h + 1.94, 2)
  }
}

function massing(f) {
  const { box } = f
  box(0.43, -0.61, -16.79, 66.43, 38.96, -0.06, sand)
  box(0.44, 38.91, -0.39, 66.44, 40.1, -0.057, sand)
  box(0.41, 40.04, -0.41, 66.46, 40.18, 0.056, lintel)
  box(24.12, 38.93, -16.96, 42.82, 50.87, -6.18, upper)
  for (const d of [6.12, 16.74]) box(23.97, 50.73, -d - 0.3, 42.91, 51.19, -d, lintel)
  for (const x of [24.01, 42.58]) box(x, 50.74, -16.81, x + 0.29, 51.16, -6.39, lintel)
  box(16.7, 38.91, -11.24, 49.7, 43.17, -5.1, sand)
  for (const x of [0.66, 59.68]) box(x, 38.95, -16.38, x + 7.14, 44.36, -9.23, sand)
  // Rear stem and shallow western podium have very different laser levels.
  box(24.71, -0.61, -46.61, 41.86, 9.82, -16.62, sand)
  box(24.69, 9.81, -24.12, 41.89, 38.97, -16.72, upper)
  box(0.38, -0.62, -46.88, 24.73, 1.83, -16.76, stone)
}

function ward(f, edge, west) {
  // West wing inferred by reflection. The laser sees the same three steps.
  const p = ([x, d]) => [west ? 66.86 - x : x, d]
  const plan = (pts) => pts.map(p)
  const wall = (l, r) => west ? edge(p(r), p(l)) : edge(p(l), p(r))
  const arc = [[84.02, -10.09], [86.02, -11.09], [88.26, -11.54], [90.29, -11.16],
    [92.21, -9.72], [93.56, -7.69], [94.15, -5.2], [92.87, -2.26], [89.81, 0.11]]
  slab(f, plan([[66.36, 0.01], ...arc, [90.25, 1.98], [65.9, 17.34]]), -0.61, 30.35, sand, 0.8)
  // Recessed upper terrace capped by a thin round-ended roof on columns.
  slab(f, plan([[66.34, 0.04], [69.28, -1.65], [75.15, 8.54], [66.25, 14.62]]), 30.32, 38, sand)
  const deck = [[66.39, 0.02], [74, -4.33], [76.06, -4.76], [78.5, -4.03], [80.33, -2.27],
    [81.12, 0.13], [80.88, 2.36], [79.36, 4.51], [75.12, 7.37], [66.13, 14.19]]
  slab(f, plan(deck), 34.16, 34.45, sand, 0.89)
  for (const a of [[73.95, -3.91], [77.1, -4.15], [79.85, -1.91], [80.46, 1.29]]) {
    const [x, d] = p(a)
    f.box(x - 0.17, 30.32, -d - 0.17, x + 0.17, 34.22, -d + 0.17, lintel)
  }
  galleries(wall([66.36, 0.01], arc[0]), 5, 3, 1.48)
  for (let j = 0; j < 4; j++) {
    const panel = wall(arc[j], arc[j + 1])
    for (let i = 0; i < 5; i++) windowBay(panel, 0.06, panel.length - 0.06, 10.34 + i * 4.11, 12.68 + i * 4.11, 2)
  }
}

// A shared sill follows the bends, with one pale projecting stile at
// each joint rather than a dark surround around every facet.
function bowWindows(f, bow, y) {
  const h = y + 2.36, rail = y + 1.14
  for (let i = 1; i < bow.length; i++) {
    const [l, d] = bow[i - 1], [r, e] = bow[i]
    const strip = (bottom, top, back, front, color, kind = 0) => f.face([
      [l, bottom, back - d], [r, bottom, back - e], [r, top, front - e], [l, top, front - d],
    ], color, kind)
    strip(y, rail, 0.04, 0.04, pane, 9.25)
    strip(rail, h, 0.04, 0.04, 0x829097, 9.25)
    strip(rail - 0.041, rail + 0.041, 0.075, 0.075, stone)
    strip(y - 0.13, y, 0.21, 0.21, lintel)
    strip(y, y, 0.21, 0.02, lintel)
    strip(y - 0.13, y - 0.13, 0, 0.21, stone)
  }
  for (const [x, d] of [bow[0], bow.at(-1)]) {
    f.face([[x, y - 0.13, -d], [x, y - 0.13, 0.21 - d], [x, y, 0.21 - d], [x, y, -d]], stone)
  }
  for (const [x, d] of bow) {
    // No buried backs or bottoms. Extend both cheeks through the angled glass.
    const l = x - 0.063, r = x + 0.063, z = 0.16 - d, back = -d - 0.05
    screen(f, l, y, r, h, z, lintel)
    for (const u of [l, r]) f.face([[u, y, back], [u, y, z], [u, h, z], [u, h, back]], stone)
    f.face([[l, h, z], [r, h, z], [r, h, back], [l, h, back]], lintel)
  }
}

function center(f, edge) {
  const bow = [[29.14, -2.4], [30.22, -2.99], [31.34, -3.51], [32.65, -3.8],
    [33.65, -3.9], [34.8, -3.8], [35.92, -3.56], [37.08, -3.12], [38.02, -2.4]]
  const plan = [[24.64, -2.4], ...bow, [42.2, -2.4], [42.2, 0.23], [24.64, 0.23]]
  slab(f, plan, 5.61, 40.54, sand)
  slab(f, [[24.56, -2.48], ...bow.map(([x, d]) => [x, d - 0.08]),
    [42.28, -2.48], [42.28, 0.1], [24.56, 0.1]], 8.85, 10.17, 0xeee9e1)
  for (let i = 0; i < 7; i++) bowWindows(f, bow, 10.28 + 4.11 * i)
  for (const x of [27.26, 39.6]) {
    const face = edge([x - 1, -2.4], [x + 1, -2.4])
    for (let i = 0; i < 7; i++) windowBay(face, 0.27, 1.73, 10.28 + 4.11 * i, 12.64 + 4.11 * i, 3, lintel)
  }
}

function lamp({ box }, x) {
  box(x - 0.59, -0.56, 18.35, x + 0.59, 1.52, 20.83, stone)
  box(x - 0.53, 1.51, 18.69, x + 0.53, 1.97, 19.76, cyan)
  box(x - 0.38, 1.93, 18.83, x + 0.38, 3.7, 19.63, 0xc1d8ce)
  for (const dx of [-0.35, 0.35]) box(x + dx - 0.034, 1.94, 19.61, x + dx + 0.034, 3.73, 19.66, cyan)
  box(x - 0.49, 3.66, 18.75, x + 0.49, 3.84, 19.71, cyan)
  box(x - 0.23, 3.81, 19, x + 0.23, 4.03, 19.44, cyan)
}

function pavilion(f, edge) {
  // A low entrance distinct from the much taller bowed bay behind it.
  const front = [[24.63, -13.89], [25.26, -15.17], [26.21, -15.83], [27.45, -16.1],
    [39.25, -16.1], [40.79, -15.25], [42.24, -13.29]]
  const plan = [...front, [42.16, 0.26], [25, 0.25], front[0]]
  slab(f, plan.slice(0, -1), -0.61, 5.68, upper)
  for (let j = 0; j < plan.length - 1; j++) {
    if (j === 7) continue
    const panel = edge(plan[j], plan[j + 1])
    const w = panel.length
    panel.box(-0.01, 5.66, -0.28, w + 0.01, 6.27, 0.091, sand)
    panel.box(-0.025, 6.25, -0.32, w + 0.025, 6.41, 0.157, lintel)
    screen(panel, 0, 0.01, w, 1.53, 0.026, stone)
    for (let y = 0.38; y < 5.67; y += 0.58) screen(panel, 0, y, w, y + 0.033, 0.049, stone)
    if (j === 1 || j === 2 || j === 4 || j === 5 || j === 6 || j === 8) {
      const count = w > 5 ? 3 : 1
      for (let n = 0; n < count; n++) {
        const x = w * (n + 0.5) / count, half = Math.min(0.76, w * 0.43)
        windowBay(panel, x - half, x + half, 1.85, 4.32, 4)
        for (let k = 1; k < 8; k++) screen(panel, x - half, 1.85 + k * 0.31, x + half, 1.88 + k * 0.31, 0.139, sand)
      }
    }
  }
  f.box(29.57, 1.27, 16.05, 35.78, 4.46, 16.29, dark)
  for (let i = 0; i < 4; i++) {
    const x = 29.64 + i * 1.51
    screen(f, x, 1.48, x + 1.4, 4.29, 16.319, pane, 9.375)
    f.box(x, 3.53, 16.28, x + 1.44, 3.62, 16.392, dark)
    const u = x + (i % 2 ? 0.13 : 1.22)
    f.box(u, 2.11, 16.31, u + 0.05, 2.68, 16.45, lintel)
  }
  for (const x of [27.45, 29.18, 35.8, 38.69]) f.box(x, 1.3, 16.09, x + 0.39, 6.37, 16.37, lintel)
  f.box(29.18, 4.47, 16.03, 36.17, 6.33, 16.36, sand)
  f.box(27.2, -0.6, 16, 39.84, 1.39, 19.32, stone)
  for (let i = 0; i < 8; i++) {
    const h = 1.39 - (i + 1) * 0.154
    f.box(28.43, -0.5, 19.32 + i * 0.32, 38.7, h, 19.64 + i * 0.32, sand)
  }

  for (const x of [28.6, 33.54, 38.52]) {
    for (const i of [0, 4, 8]) {
      const z = 19.32 + i * 0.32, h = 1.39 - i * 0.154
      f.box(x - 0.037, h - 0.2, z - 0.036, x + 0.037, h + 0.91, z + 0.036, dark)
    }
    for (const u of [x - 0.036, x + 0.036]) {
      f.face([[u, 2.24, 19.3], [u, 2.32, 19.3], [u, 1.08, 21.89], [u, 1, 21.89]], dark)
    }
    f.face([[x - 0.036, 2.32, 19.3], [x + 0.036, 2.32, 19.3], [x + 0.036, 1.08, 21.89], [x - 0.036, 1.08, 21.89]], dark)
  }
  for (const x of [27.82, 39.29]) lamp(f, x)
}

export function draw(batch, { ring }) {
  const edge = segments(batch, ring)
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  massing(f)
  for (const west of [true, false]) ward(f, edge, west)
  galleries(edge([0.43, 0.06], [24.64, 0.06]), 7, 4, 2.56, 0)
  galleries(edge([42.2, 0.06], [66.43, 0.06]), 7, 4, 2.56, 3)
  center(f, edge)
  pavilion(f, edge)
}
