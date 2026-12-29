import { rowFrame } from './row-frame.js'

const brick = 0x93493e, red = 0x713930, joint = 0x552f2c, brown = 0x49302a
const cream = 0xe9d9c1, ivory = 0xffecd2, sand = 0xb8a387, shade = 0x897660
const slate = 0x56565b, glass = 0x546878, bronze = 0x443630
const eave = 10.93

function panel({ face }, a, y, b, h, z, color, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

function cornice({ box, length: w }, dentils) {
  box(0, 9.43, -0.07, w, 9.68, 0.17, sand)
  box(0, 9.68, -0.07, w, 10.18, 0.236, cream)
  box(0, 10.18, -0.07, w, 10.31, 0.307, ivory)
  box(0, 10.31, -0.07, w, 10.74, 0.18, shade)
  box(0, 10.74, -0.074, w, eave, 0.49, cream)
  if (dentils) for (let x = 0.114; x < w - 0.16; x += 0.432) box(x, 10.47, 0.135, x + 0.15, 10.74, 0.382, cream)
}

function pediment({ face }, w, x, bottom, top, z, thickness) {
  face([[0, bottom, z], [w, bottom, z], [x, top, z]], brick)
  for (const a of [0, w]) {
    const strip = (y, d, v) => [[a, bottom + y, z + d], [x, top + y, z + d],
      [x, top + v, z + d], [a, bottom + v, z + d]]
    const front = strip(-thickness, 0.38, 0.06)
    const back = strip(-thickness, -0.052, 0.06)
    face(front, cream)
    face([front[0], front[1], back[1], back[0]], shade)
    face([front[2], front[3], back[3], back[2]], slate)
    face(strip(-thickness * 0.38, 0.41, 0.06), ivory)
  }
}

function capital({ box, face }, x, w, front, z) {
  box(x - 0.39 * w, 8.84, z, x + 0.39 * w, 9.32, front, sand)
  box(x - 0.53 * w, 9.32, z, x + 0.53 * w, 9.43, front + 0.071, ivory)
  for (let j = -2; j <= 2; j++) {
    const a = x + j * 0.147 * w, b = a + j * 0.072 * w
    face([[a - 0.053 * w, 8.86, front + 0.01], [a + 0.053 * w, 8.86, front + 0.01],
      [b + 0.059 * w, 9.28, front + 0.155], [b - 0.059 * w, 9.28, front + 0.155]], cream)
    box(b - 0.06 * w, 9.2, front - 0.028, b + 0.06 * w, 9.31, front + 0.163, ivory)
  }
}

function pilaster(f, x, z = 0) {
  f.box(x - 0.378, 1.44, z - 0.101, x + 0.378, 1.76, z + 0.29, cream)
  f.box(x - 0.294, 1.76, z - 0.1, x + 0.294, 8.84, z + 0.217, cream)
  capital(f, x, 0.94, z + 0.28, z - 0.06)
}

// Recess the actual panes behind the brick and the concentric pale arches.
function light(f, x, width, y, top) {
  const { face, box } = f, radius = width / 2, spring = top - radius - 0.31
  const l = x - radius, r = x + radius, depth = -0.187
  const p = (i, s, z) => [x + s * Math.cos(Math.PI * i / 14), spring + s * Math.sin(Math.PI * i / 14), z]
  for (let i = 0; i < 14; i++) {
    const ring = (s, a, z, c) => face([p(i, s, z), p(i + 1, s, z), p(i + 1, a, z), p(i, a, z)], c)
    const u = p(i, radius, 0), v = p(i + 1, radius, 0)
    face([u, v, [v[0], 9.5, 0], [u[0], 9.5, 0]], brick)
    face([u, v, p(i + 1, radius, depth), p(i, radius, depth)], joint)
    face([p(i, radius, depth), p(i + 1, radius, depth), [x, spring, depth]], glass, 9.375)
    ring(radius, radius + 0.31, 0.075, cream)
    ring(radius + 0.195, radius + 0.25, 0.09, sand)
    face([p(i, radius + 0.31, 0), p(i + 1, radius + 0.31, 0),
      p(i + 1, radius + 0.31, 0.075), p(i, radius + 0.31, 0.075)], shade)
  }
  panel(f, l, y, r, spring, depth, glass, 9.375)
  for (const a of [l, r]) {
    face([[a, y, 0], [a, spring, 0], [a, spring, depth], [a, y, depth]], joint)
    const d = a < x ? a - 0.27 : a
    box(d, y, -0.048, d + 0.27, spring, 0.09, cream)
    box(d - 0.058, spring - 0.072, -0.048, d + 0.328, spring + 0.085, 0.154, ivory)
  }
  box(l - 0.34, y - 0.104, depth, r + 0.34, y, 0.211, cream)
  panel(f, x - 0.027, y, x + 0.027, spring + radius - 0.005, depth + 0.016, sand)
  for (let j = 1; j <= 5; j++) {
    const h = y + (spring - y) * j / 5
    panel(f, l, h - 0.025, r, h + 0.025, depth + 0.029, cream)
  }
}

function elevation(f, axes, pilasters, y, h, width) {
  const { length: w, box } = f
  panel(f, 0, -1.2, w, 1.45, 0, sand)
  panel(f, 0, 1.45, w, y, 0, brick)
  box(0, 1.35, -0.105, w, 1.53, 0.171, cream)
  let start = 0
  for (const x of axes) {
    const left = x - width / 2
    panel(f, start, y, left, 9.5, 0, brick)
    if (pilasters.length) {
      box(start, 3.27, -0.049, left, 3.41, 0.139, sand)
      box(start, 7.84, -0.049, left, 8, 0.145, cream)
    }
    light(f, x, width, y, h)
    start = x + width / 2
  }
  panel(f, start, y, w, 9.5, 0, brick)
  if (!pilasters.length) box(0, y - 0.159, -0.062, w, y - 0.03, 0.191, cream)
  for (const x of pilasters) pilaster(f, x)
  cornice(f, true)
}

function column(f, x) {
  const { face, box } = f
  box(x - 0.618, 1.52, -1.23, x + 0.618, 1.86, 0.08, sand)
  const shaft = (i, y, radius) => {
    const angle = i * Math.PI / 20
    const r = i % 2 ? radius - 0.039 : radius
    return [x + Math.cos(angle) * r, y, -0.57 + Math.sin(angle) * r]
  }
  for (let i = 0; i < 40; i++) {
    face([shaft(i, 1.86, 0.556), shaft(i + 1, 1.86, 0.556),
      shaft(i + 1, 8.84, 0.476), shaft(i, 8.84, 0.476)], i % 2 ? cream : ivory)
  }
  capital(f, x, 1.38, 0.018, -1.12)
}

function portico(f) {
  const { face, box, length: w } = f
  box(0, -1.2, -1.86, w, 1.54, 0.38, shade)
  // Portico depth from the two projecting wings. The steps are estimated
  // behind a fence, kept within the forecourt short of the mapped footpath.
  for (let i = 0; i < 8; i++) box(0.22, -1.07, 0.38 + i * 0.239, w - 0.22, 1.37 - i * 0.17, 0.619 + i * 0.239, sand)
  panel(f, -0.19, 1.54, 12.64, 9.51, -1.82, red)
  for (const x of [2.85, 6.33, 9.83]) {
    const main = x === 6.33, width = main ? 1.23 : 0.96, h = main ? 5.13 : 4.39
    panel(f, x - width, 1.54, x + width, h, -1.767, brown)
    panel(f, x - 0.824, 6.95, x + 0.824, 8.33, -1.766, glass, 9.375)
    for (const sign of [-1, 1]) {
      const p = x + sign * (width + 0.094), q = x + sign * 0.842
      box(p - 0.1, 1.53, -1.85, p + 0.1, h, -1.56, cream)
      box(q - 0.081, 6.89, -1.82, q + 0.081, 8.43, -1.653, cream)
      for (let i = 0; i < 3; i++) {
        const a = x + sign * width / 2, y = 1.71 + i * 0.834
        panel(f, a - width * 0.35, y, a + width * 0.35, y + 0.621, -1.742, bronze)
      }
      const end = x + (width + 0.28) * sign
      face([[x, h + 0.47, -1.453], [end, h, -1.453], [end, h + 0.164, -1.453], [x, h + 0.634, -1.453]], cream)
    }
    box(x - width - 0.28, h - 0.116, -1.82, x + width + 0.28, h + 0.031, -1.475, ivory)
    for (const y of [6.835, 8.33]) box(x - 0.944, y, -1.821, x + 0.944, y + 0.121, -1.64, cream)
  }
  for (const x of [1.06, 4.64, 8.14, 11.56]) column(f, x)
  for (const x of [0.456, 12.17]) pilaster(f, x, -1.8)
  box(0, 9.43, -1.87, w, 9.77, -0.012, sand)
  cornice(f, true)
  pediment(f, w, 6.3, eave, 14.3, 0, 0.403)
}

// Intersections of the measured ridges. The transept flares out either side
// of a short plateau; the back falls away from its southern edge.
function roof({ face, box, length: w }) {
  const p = (x, d, y = eave) => [x, y, -d]
  const facet = (...points) => face(points, slate)
  const peak = p(6.3, 0, 14.3), ridge = p(6.3, 7.45, 14.1)
  const end = p(6.3, 35.7, 14.25)
  const left = p(-4.892, 7.13), right = p(17.129, 7.528)
  for (const [corner, joint, outer, side] of [[p(0, 0), p(-0.182, 1.857), p(-5.688, 1.758), p(-5.787, 7.263)],
    [p(w, 0), p(12.619, 1.791), p(18.124, 1.89), p(18.024, 7.395)]]) {
    const rightSide = corner[0] > 0
    const valley = p(rightSide ? 11.15 : 1.51, 5.88, 11.69)
    facet(corner, peak, ridge, valley)
    facet(corner, joint, valley)
    facet(joint, outer, valley)
    facet(outer, side, valley)
    const shoulder = rightSide ? right : left
    facet(side, shoulder, valley)
    facet(shoulder, ridge, valley)
  }
  const a = p(-5.24, 28.5), b = p(17.046, 28.587), c = p(17.941, 28.454)
  facet(left, ridge, end, a)
  facet(ridge, right, b, end)
  const head = p(18.077, 35.7, 14.25), tail = p(-5.354, 35.7, 14.25)
  facet(a, end, tail)
  facet(b, c, head, end)
  const foot = p(-5.522, 46.114), g = p(18.207, 42.599), j = p(16.864, 42.798), k = p(16.947, 46.446)
  const u = p(-1.63, 35.7, 14.25), v = p(13.83, 35.7, 14.25)
  const m = p(-1.63, 39, 14.23), n = p(13.83, 39, 14.23)
  facet(head, v, n, g)
  facet(g, j, n)
  facet(n, j, k)
  facet(u, v, n, m)
  facet(tail, u, m, p(-5.462, 42.8))
  facet(p(-5.462, 42.8), m, foot)
  facet(foot, m, n, k)
  box(6.01, 13.83, -24.81, 6.68, 15.43, -23.71, shade)
}

export function draw(batch, { ring }) {
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  portico(wall(0))
  roof(wall(0))
  for (const i of [2, 3, 14]) elevation(wall(i), [wall(i).length / 2], [], 3.34, 9.05, 1.78)
  elevation(wall(5), [2, 6.49, 10.41, 14.79, 19.22], [4.23, 8.44, 12.61, 17.05], 2.24, 8.98, 1.76)
  elevation(wall(7), [1.49, 4.28, 7.12, 9.97, 12.74], [2.9, 5.72, 8.51, 11.35], 2.33, 9.1, 1.47)
  pediment(wall(7), wall(7).length, 7.25, eave, 14.25, 0, 0.34)
  for (const i of [4, 6, 8, 9, 10, 11, 12, 13]) {
    const f = wall(i)
    panel(f, 0, -1.2, f.length, 1.45, 0, sand)
    panel(f, 0, 1.45, f.length, 9.49, 0, brick)
    cornice(f, false)
  }
  for (const i of [1, 15]) cornice(wall(i), false)
}
