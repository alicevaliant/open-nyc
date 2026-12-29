import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 159 Willow. The third tier has shorter sash, not dormers. Heights
// are relative to the sidewalk; +z projects from the wall toward Willow.
const brick = 0xa95146, joint = 0xb25b4e, stone = 0x9e7969, edge = 0xb8937b,
  shade = 0x76584e, iron = 0x30292a, glint = 0x514747, brass = 0xc49858,
  slab = 0x846a5b, timber = 0x594235, base = -0.6

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function stroke({ face }, x, y, a, b, z, width, color) {
  const k = width / (2 * Math.hypot(a - x, b - y)), u = k * (b - y), v = k * (x - a)
  face([[x + u, y + v, z], [a + u, b + v, z], [a - u, b - v, z], [x - u, y - v, z]], color)
}

// Split each course only where it meets an aperture. The same clear spans
// bound the actual brick faces and the thin mortar lines over them.
function wall(f, width, y, h, holes, color, mortar) {
  function spans(low, high, z, tint, row) {
    let l = 0
    function fill(r) {
      if (r <= l) return
      panel(f, l, low, r, high, z, tint)
      if (row === undefined || color !== brick) return
      for (let x = 0.11 * ((row * 13) % 21); x < r - 0.03; x += 2.31) {
        if (x > l + 0.03 && low > y + 0.07) panel(f, x, low - 0.065, x + 0.009, low, z, tint)
      }
    }
    for (const [a, b, c, d] of holes) {
      if (b >= high || d <= (row === undefined ? low : low - 0.065)) continue
      fill(a)
      l = c
    }
    fill(width)
  }
  const cuts = [...new Set([y, h, ...holes.flatMap(([, b, , d]) => [b, d])])].sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; i++) spans(cuts[i - 1], cuts[i], 0, color)
  if (mortar) {
    for (let i = 1; y + i * 0.074 < h; i++) {
      const level = y + i * 0.074
      spans(level - 0.009, level, 0.009, mortar, i)
    }
  }
  for (const [l, b, r, t, depth] of holes) {
    const pts = [[l, b], [l, t], [r, t], [r, b]]
    for (let i = 0; i < 4; i++) {
      const a = pts[i], c = pts[(i + 1) % 4]
      f.face([[...a, 0], [...a, -depth], [...c, -depth], [...c, 0]], color, 0, i === 3 ? 0.87 : 0.56)
    }
  }
}

function lintel(f, l, h, r) {
  const x = (l + r) / 2, a = l - 0.14, b = r + 0.14
  f.box(a, h, -0.02, b, h + 0.245, 0.083, shade)
  // Five sunk panels, shorter at the ends. Catch light on the lower bevels.
  const stops = [a, a + 0.21, x - 0.17, x + 0.17, b - 0.21, b]
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1] + 0.013, q = stops[i] - 0.013
    panel(f, p, h + 0.012, q, h + 0.235, 0.094, stone)
    panel(f, p + 0.024, h + 0.048, q - 0.024, h + 0.198, 0.098, shade)
    panel(f, p + 0.033, h + 0.048, q - 0.033, h + 0.176, 0.103, 0xaa8370)
    panel(f, p + 0.032, h + 0.04, q - 0.032, h + 0.059, 0.108, edge)
  }
}

function sash(f, [l, y, r, h, depth], warm) {
  const z = -depth, mid = (y + h) / 2
  panel(f, l, y, r, h, z, warm ? 0x9b8975 : y > 9 ? 0x6987a0 : 0x596874, warm ? 9.25 : 9.375)
  for (const a of [l, r - 0.061]) f.box(a, y, z - 0.01, a + 0.061, h, z + 0.082, iron)
  for (const a of [y, h - 0.059]) panel(f, l, a, r, a + 0.059, z + 0.085, iron)
  for (const b of [y, mid]) {
    const d = z + (b === y ? 0.052 : 0.026), center = b + (h - y) / 4
    for (const i of [1, 2]) {
      const x = l + 0.06 + (i * (r - l - 0.12)) / 3
      panel(f, x - 0.011, b, x + 0.011, b + mid - y, d, iron)
    }
    panel(f, l, center - 0.011, r, center + 0.011, d + 0.008, iron)
  }
  f.box(l + 0.06, mid - 0.033, z - 0.01, r - 0.06, mid + 0.033, z + 0.1, iron)
  f.box(l - 0.075, y - 0.135, -0.015, r + 0.075, y, 0.13, stone)
  lintel(f, l, h, r)
}

function entrance(f, [l, y, r, h, depth]) {
  const { box } = f, z = -depth, x = (l + r) / 2
  lintel(f, l, h, r)
  panel(f, l, y, r, 4.02, z, iron)
  box(l, y + 0.003, z, r, y + 0.061, 0.016, stone)
  panel(f, x - 0.53, y + 0.07, x + 0.53, 3.9, z + 0.033, timber)
  for (const a of [x - 0.46, x + 0.05]) {
    for (const [b, t] of [[1.72, 2.29], [2.4, 2.61], [2.73, 3.49], [3.59, 3.8]]) {
      panel(f, a, b, a + 0.41, t, z + 0.046, iron)
      box(a + 0.032, b + 0.03, z, a + 0.378, t - 0.03, z + 0.068, 0x694d39)
    }
  }
  box(x - 0.198, 2.43, z + 0.045, x + 0.198, 2.49, z + 0.087, brass)
  box(x - 0.035, 3.13, z + 0.03, x + 0.035, 3.22, z + 0.127, brass)
  const handle = (i) => [x + 0.057 * Math.cos(i * Math.PI / 6), 3.08 + 0.084 * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 12; i++) stroke(f, ...handle(i), ...handle(i + 1), z + 0.12, 0.018, brass)
  for (const a of [l + 0.244, r - 0.244]) {
    box(a - 0.092, y, z - 0.015, a + 0.092, 4.02, -0.21, iron)
    // Recessed round shafts stand forward of the paneled leaf, not on the sidewalk.
    const p = (i, b, radius) => [a + radius * Math.cos(i * Math.PI / 5), b, -0.118 + radius * Math.sin(i * Math.PI / 5)]
    for (let i = 0; i < 10; i++) {
      f.face([p(i, 1.81, 0.109), p(i + 1, 1.81, 0.109), p(i + 1, 3.81, 0.093), p(i, 3.81, 0.093)], glint, 0, 0.86 + 0.2 * Math.sin(i))
    }
    for (const [b, t, w] of [[y,1.75,0.139],[1.75,1.82,0.15],[3.8,3.88,0.117],[3.88,3.96,0.15]]) {
      box(a - w, b, -0.28, a + w, t, 0.033, iron)
    }
  }
  for (const a of [l - 0.15, r - 0.01]) box(a, 3.91, -0.02, a + 0.16, 4.1, 0.075, stone)
  box(l, 3.95, z, r, 4.05, 0.057, iron)
  box(l, 4.05, -0.29, r, 4.1, 0.08, glint)
  panel(f, l, 4.02, r, h, -0.226, 0x806e56, 9.25)
  for (const a of [l, r - 0.085]) box(a, 4.09, -0.24, a + 0.085, h, -0.12, iron)
  box(l, h - 0.054, -0.24, r, h, -0.12, iron)
  const w = (r - l) / 3
  for (let j = 0; j < 3; j++) {
    const center = l + w * (j + 0.5)
    const point = (i) => [center + 0.302 * Math.cos(i * Math.PI / 7), 4.345 + 0.148 * Math.sin(i * Math.PI / 7)]
    for (let i = 0; i < 14; i++) stroke(f, ...point(i), ...point(i + 1), -0.174, 0.018, iron)
    panel(f, center - 0.012, 4.09, center + 0.012, h, -0.164, glint)
  }
  panel(f, l, 4.33, r, 4.355, -0.153, iron)
}

// The two runs of ornamental iron enclose the flight. The street fence
// stops at the openwork gateposts; leave the path between them clear.
function stoop(f) {
  const { box, face } = f, landing = 0.94, run = 0.258, end = landing + 7 * run
  box(0.26, 1.33, -0.02, 2.19, 1.46, landing, slab)
  box(0.225, 1.46, -0.025, 2.225, 1.52, landing + 0.032, edge)
  for (const x of [0.28, 1.99]) box(x, 0, -0.01, x + 0.18, 1.33, landing, slab)
  for (let i = 1; i <= 7; i++) {
    const z = end - i * run, h = 0.19 * i
    box(0.345, 0, z, 2.105, h - 0.052, z + run, slab)
    box(0.31, h - 0.052, z, 2.14, h, z + run + 0.031, edge)
  }
  for (const x of [0.373, 2.077]) {
    const rail = (z) => 2.41 - (z - landing) * 0.19 / run
    for (const dx of [-0.026, 0.026]) {
      const at = (z, h) => [x + dx, rail(z) + h, z]
      face([at(landing, 0), at(end, 0), at(end, 0.053), at(landing, 0.053)], iron)
    }
    for (const h of [0, 0.053]) {
      const at = (z, dx) => [x + dx, rail(z) + h, z]
      face([at(landing, -0.026), at(end, -0.026), at(end, 0.026), at(landing, 0.026)], h ? glint : iron)
    }
    box(x - 0.027, 2.41, 0.02, x + 0.027, 2.463, landing, iron)
    // A short level return connects the pitch to the back of the newel.
    box(x - 0.047, rail(end), end, x + 0.047, rail(end) + 0.053, 3.06, iron)
    for (let i = 0; i <= 7; i++) {
      const z = 0.05 + i * (landing - 0.05) / 7
      box(x - 0.015, 1.52, z - 0.015, x + 0.015, 2.42, z + 0.015, iron)
      for (const b of [1.91, 2.28]) box(x - 0.027, b, z - 0.027, x + 0.027, b + 0.048, z + 0.027, glint)
    }
    for (let i = 0; i < 14; i++) {
      const z = landing + run * (i + 0.56) / 2
      box(x - 0.014, 1.33 - 0.19 * Math.floor(i / 2), z - 0.014, x + 0.014, rail(z) + 0.02, z + 0.014, iron)
    }
  }
  for (const x of [0.255, 2.195]) {
    for (const dx of [-0.078, 0.078]) {
      for (const z of [3.045, 3.201]) box(x + dx - 0.014, 0, z - 0.014, x + dx + 0.014, 1.34, z + 0.014, iron)
      stroke(f, x, 1.55, x + dx, 1.34, 3.202, 0.016, iron)
      stroke(f, x, 1.28, x + dx, 1.07, 3.217, 0.016, iron)
      stroke(f, x + dx, 1.07, x, 0.8, 3.217, 0.016, iron)
    }
    box(x - 0.109, 1.31, 3.018, x + 0.109, 1.35, 3.228, iron)
    box(x - 0.021, 1.33, 3.181, x + 0.021, 1.57, 3.223, glint)
  }
  const stop = f.length - 0.055
  for (const y of [0.12, 0.93]) box(2.23, y, 3.121, stop, y + 0.033, 3.154, iron)
  for (let i = 0; i <= 35; i++) {
    const x = 2.33 + (stop - 2.33) * i / 35
    box(x - 0.012, 0, 3.126, x + 0.012, 1.075, 3.15, iron)
    if (i % 5 === 0) box(x - 0.027, 0.99, 3.11, x + 0.027, 1.1, 3.165, glint)
  }
}

function planting(f) {
  const { box, face } = f
  function leaves(x, y, z, r, h) {
    const ring = (i, scale, height) => {
      const a = i * Math.PI / 4 + x
      return [x + scale * r * Math.cos(a), y + h * height, z + scale * r * Math.sin(a)]
    }
    for (let i = 0; i < 8; i++) {
      const p = (j) => ring(j, 1, 0.62 + 0.16 * Math.sin(7 * x + j * Math.PI / 2))
      face([ring(i, 0.78, 0), ring(i + 1, 0.78, 0), p(i + 1), p(i)], i % 2 ? 0x2e422a : 0x32432d)
      face([p(i), p(i + 1), [x, y + h, z]], i % 3 ? 0x465e38 : 0x536443)
    }
  }
  box(3.075, 2.162, 0.07, 4.295, 2.398, 0.382, timber)
  box(3.046, 2.379, 0.041, 4.324, 2.424, 0.403, iron)
  for (const x of [3.36, 4.01]) {
    box(x - 0.022, 1.908, 0, x + 0.022, 2.22, 0.064, iron)
    for (const dx of [-0.02, 0.02]) {
      const a = x + dx
      face([[a, 1.94, 0.04], [a, 1.99, 0.04], [a, 2.18, 0.369], [a, 2.14, 0.369]], iron)
    }
  }
  for (let i = 0; i < 6; i++) leaves(3.176 + 0.204 * i, 2.412, 0.22, 0.155, 0.202 + 0.064 * Math.sin(i * 5))
  box(0.457, 1.52, 0.5, 0.727, 1.575, 0.77, 0xd3c0a6)
  const urn = (i, y, r) => [0.592 + r * Math.cos(i * Math.PI / 6), y, 0.635 + r * Math.sin(i * Math.PI / 6)]
  for (const [b, r, h, s] of [[1.575, 0.127, 1.68, 0.075], [1.68, 0.075, 1.76, 0.15],
    [1.76, 0.15, 1.855, 0.17], [1.855, 0.17, 1.88, 0.186]]) {
    for (let i = 0; i < 12; i++) {
      face([urn(i, b, r), urn(i + 1, b, r), urn(i + 1, h, s), urn(i, h, s)], i % 2 ? 0xe0ceb1 : 0xc8b696)
    }
  }
  leaves(0.592, 1.86, 0.635, 0.169, 0.323)
  for (let i = 0; i < 7; i++) leaves(4.91 + i * 0.315, 0, 2.23 + 0.2 * Math.sin(i), 0.434, 1.35 + 0.17 * Math.sin(i * 4))
}

function frontage(f, { cornice }) {
  const { box, length: w } = f
  const door = [0.365, 1.52, 2.105, 4.6, 0.54]
  const bays = [[3.12, 2.30, 4.26, 4.38, 0.18], [5.28, 2.30, 6.42, 4.38, 0.18]]
  for (const [y, h] of [[5.97, 8.16], [9.39, 11.01]]) {
    for (const x of [1.62, 3.68, 5.82]) bays.push([x - 0.57, y, x + 0.57, h, 0.18])
  }
  wall(f, w, 1.52, 11.9, [door, ...bays], brick, joint)
  entrance(f, door)
  bays.forEach((bay, i) => sash(f, bay, [0, 3, 4].includes(i)))
  wall(f, w, base, 1.52, [[3.19, 0.08, 4.19, 1.07, 0.21]], slab)
  panel(f, 3.19, 0.08, 4.19, 1.07, -0.21, 0x3c4549, 9.375)
  for (let i = 1; i < 8; i++) {
    const x = 3.19 + i * 0.125
    box(x - 0.015, 0.08, -0.08, x + 0.015, 1.07, -0.05, iron)
  }
  box(2.21, 1.30, -0.03, w, 1.52, 0.067, stone)
  box(2.53, 0.72, 0.01, 2.683, 1.025, 0.172, 0xd2a568, 9)
  for (const y of [0.67, 1.025]) box(2.50, y, 0, 2.713, y + 0.05, 0.20, iron)
  box(6.877, 0.07, 0.02, 6.984, 11.95, 0.147, iron)
  for (let j = 0; j < 6; j++) {
    const y = 0.37 + j * 2.14
    box(6.85, y, -0.02, 7.011, y + 0.042, 0.168, glint)
  }
  // The roof rolls down behind the tall dark fascia, not to the lip.
  box(0.009, 11.9, -0.18, w, cornice, 0.094, iron)
  for (const [y, h, z, color] of [
    [11.90, 11.965, 0.154, glint], [12.205, 12.238, 0.138, glint],
    [12.405, 12.478, 0.271, glint], [12.478, 12.619, 0.325, iron],
    [12.619, cornice, 0.413, 0x443e42],
  ]) box(0.006, y, 0.085, w - 0.006, h, z, color)
  for (let i = 0; i < 52; i++) {
    const x = w * (i + 0.5) / 52
    box(x - 0.04, 12.234, 0.087, x + 0.04, 12.405, 0.206, 0x484245)
  }
  stoop(f)
  planting(f)
}

function shell(f, side, ring, { profile, rearLeft, rearRight }) {
  const { box, face, length: w } = f, unit = TILE / 4096
  const [[i, j], [k, l]] = ring
  const u = (k - i) * unit / w, v = (l - j) * unit / w
  const [, , c, d] = ring.map(([x, z]) => [
    ((x - i) * u + (z - j) * v) * unit, ((x - i) * v - (z - j) * u) * unit,
  ])
  const left = (s) => [s * d[0] / d[1], s], right = (s) => [w + s * (c[0] - w) / c[1], s]
  const at = ([x, s], h) => [x, h, -s]
  const wallFace = (a, b, y, h, foot = base) => {
    face([at(a, foot), at(b, foot), at(b, h), at(a, y)], 0x955044, 0, 0.84)
  }
  const [step, height] = profile.at(-1)
  // One narrow recess on the brick end. Don't continue the three bays
  // around the corner, or add openings to the unseen lower rooms.
  const vent = [4.57, 5.03, 4.79, 5.47, 0.144]
  wall(side, side.length * step / c[1], base, 9.76, [vent], 0x85483b, 0xa56453)
  panel(side, 4.57, 5.03, 4.79, 5.47, -0.144, 0x252124)
  for (let n = 1; n < profile.length; n++) {
    const [s, y] = profile[n - 1], [t, h] = profile[n]
    wallFace(left(s), left(t), y, h)
    const l = s * side.length / c[1], r = t * side.length / c[1]
    side.face([[l, 9.76, 0], [r, 9.76, 0], [r, h, 0], [l, y, 0]], 0x85483b)
    // Stop the exposed return's bed joints at the changing rake.
    for (let b = base + 141 * 0.074; b < Math.max(y, h); b += 0.074) {
      const cut = l + (r - l) * (b - y) / (h - y)
      panel(side, b < y ? l : cut, b - 0.009, b < h ? r : cut, b, 0.009, 0xa56453)
    }
    face([at(left(s), y), at(right(s), y), at(right(t), h), at(left(t), h)], n === 1 ? 0x6d6966 : 0x615f61, 5)
  }
  const a = left(step), b = right(step), split = 3.04, p = [split, step]
  const q = [split, d[1] + (c[1] - d[1]) * (split - d[0]) / (c[0] - d[0])]
  wallFace(a, p, height, height, rearLeft)
  wallFace(p, b, height, height, rearRight)
  wallFace(p, q, rearLeft, rearLeft, rearRight)
  for (const [path, h] of [[[a, d, q, p], rearLeft], [[b, c, q, p], rearRight]]) {
    face(path.map((point) => at(point, h)), 0x817876, 5)
    wallFace(path[0], path[1], h, h)
    wallFace(path[1], path[2], h, h)
  }
  // Raised patches on the falling back pitch. No rear photo for lights.
  for (const [x, r, h] of [[3.53, 4.52, 11.88], [5.61, 6.45, 11.90]]) {
    box(x, 10.06, -12.52, r, h - 0.077, -10.31, 0x665654)
    box(x - 0.03, h - 0.077, -12.56, r + 0.03, h, -10.27, 0x79716d, 5)
  }
  for (const [x, depth, length, h] of [
    [0.464, 3.28, 1.53, 15.58], [0.774, 9.41, 0.99, 15.32],
    [7.045, 3.15, 1.48, 15.30], [7.21, 9.31, 1.06, 14.96],
  ]) {
    const s = -depth - length / 2, t = -depth + length / 2
    box(x - 0.204, 11.81, s, x + 0.204, h - 0.155, t, 0x964f3f)
    box(x - 0.22, h - 0.155, s - 0.025, x + 0.22, h - 0.066, t + 0.025, shade)
    box(x - 0.239, h - 0.066, s - 0.05, x + 0.239, h, t + 0.05, edge)
    for (const z of [-depth - length / 4, -depth + length / 4]) {
      face([[x - 0.14, h + 0.009, z - 0.13], [x + 0.14, h + 0.009, z - 0.13],
        [x + 0.14, h + 0.009, z + 0.13], [x - 0.14, h + 0.009, z + 0.13]], iron)
    }
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, rowFrame(m, ring[1], ring[2], -0.68), ring, fit)
  frontage(f, fit)
}
