import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xa06151, stone = 0xc9bdab, pale = 0xe5dac4, shadow = 0x75625a
const sash = 0xe6ddd0, iron = 0x312d32, glass = 0x414a56

// Depth is measured from the map front, positive into the lot.
function shell({ face, length }, ring, fit) {
  const [a, b] = ring, s = TILE / 4096
  const u = (b[0] - a[0]) * s / length, v = (b[1] - a[1]) * s / length
  const [A, B, C, D, E, F] = ring.map(([x, z]) => {
    const i = (x - a[0]) * s, j = (z - a[1]) * s
    return [i * u + j * v, i * v - j * u]
  })
  const at = ([x, d], h) => [x, h, -d]
  const edge = ([x, d], [X, D], h) => [x + (X - x) * (h - d) / (D - d), h]
  const wall = (l, r, h, t = h, base = -1.4) =>
    face([at(l, base), at(r, base), at(r, t), at(l, h)], 0x926e60, 0, 0.82)
  let left = A, right = B, height = fit.eave
  for (const [depth, top] of fit.profile) {
    const l = edge(A, F, depth), r = edge(B, C, depth)
    wall(left, l, height, top)
    wall(right, r, height, top)
    face([at(left, height), at(right, height), at(r, top), at(l, top)], 0x78757b, 5)
    left = l
    right = r
    height = top
  }
  wall(left, right, height, height, fit.tail)
  const p = edge(A, F, D[1])
  for (const [l, r] of [[left, p], [p, F], [right, C], [C, D], [D, E], [E, F]]) wall(l, r, fit.tail)
  for (const points of [[left, right, C, D], [left, D, p], [p, D, E, F]]) {
    face(points.map(q => at(q, fit.tail)), 0x918887, 5)
  }
}

function lintel({ face, box }, x, t, r) {
  box(x - r - 0.07, t, 0, x + r + 0.07, t + 0.15, 0.09, shadow)
  for (let i = 0; i < 7; i++) {
    const key = i === 3, y = t + (key ? 0.64 : 0.49), z = key ? 0.18 : 0.12
    const l = (i - 3.5) / 3.5, u = (i - 2.5) / 3.5 - 0.012
    const block = d => [[x + l * (r + 0.07), t + 0.15, d], [x + u * (r + 0.07), t + 0.15, d],
      [x + u * (r + 0.35), y, d], [x + l * (r + 0.35), y, d]]
    const f = block(z), b = block(0)
    face(f, key ? pale : stone)
    for (let j = 0; j < 4; j++) face([f[j], f[(j + 1) % 4], b[(j + 1) % 4], b[j]], stone, 0, 0.8)
  }
}

function hood({ box }, x, y, h, r) {
  for (const side of [-1, 1]) {
    const s = x + side * (r + 0.155)
    box(s - 0.155, y, 0, s + 0.155, h + 0.62, 0.12, stone)
    box(s - 0.08, y, 0.12, s + 0.08, h + 0.62, 0.17, pale)
    box(s - 0.11, h - 0.49, 0.17, s + 0.11, h + 0.56, 0.24, stone)
    for (const t of [h - 0.43, h + 0.42]) box(s - 0.065, t, 0.24, s + 0.065, t + 0.11, 0.29, shadow)
  }
  box(x - r, h, 0, x + r, h + 0.62, 0.135, stone)
  for (const t of [h + 0.14, h + 0.22, h + 0.54]) box(x - r, t, 0.13, x + r, t + 0.052, 0.21, pale)
  box(x - 0.98, h + 0.62, 0, x + 0.98, h + 0.75, 0.34, shadow)
  for (let i = -4; i <= 4; i++) box(x + i * 0.21 - 0.06, h + 0.62, 0.3, x + i * 0.21 + 0.06, h + 0.75, 0.4, pale)
  box(x - 1.05, h + 0.75, 0, x + 1.05, h + 0.88, 0.46, pale)
}

function windows(f, fit) {
  const { box, face, length: w } = f
  const wall = (l, b, r, t, c) => face([[l, b, 0], [r, b, 0], [r, t, 0], [l, t, 0]], c)
  // Below the visible stone band the photograph runs out. Leave this face plain.
  wall(0, -1.4, w, 4.74, stone)
  let prev = 4.74
  for (const [y, h, radius] of [[4.79, 7.78, 0.58], [9.73, 11.61, 0.59], [13.39, 14.7, 0.54]]) {
    wall(0, prev, w, y, brick)
    let last = 0
    for (const [i, axis] of fit.axes.entries()) {
      const far = i === 4 && h === 11.61, x = far ? 13.37 : axis, r = far ? 0.55 : radius
      const l = x - r, a = x + r, z = -0.215
      wall(last, y, l, h, brick)
      last = a
      const rim = d => [[l, y, d], [a, y, d], [a, h, d], [l, h, d]]
      const p = rim(z), q = rim(0)
      face(p, glass, 9.375)
      for (let j = 0; j < 4; j++) face([p[j], q[j], q[(j + 1) % 4], p[(j + 1) % 4]], shadow)
      for (const c of [l, a - 0.042]) box(c, y, z, c + 0.042, h, -0.12, sash)
      for (const c of [x - r / 3, x + r / 3]) box(c - 0.013, y, z, c + 0.013, h, -0.17, sash)
      for (let j = 1; j <= 3; j++) {
        const t = y + (h - y) * j / 4, mid = j === 2
        box(l, t, -0.169, a, t + (mid ? 0.063 : 0.027), mid ? -0.09 : -0.135, sash)
      }
      box(l - 0.1, y - 0.088, -0.18, a + 0.1, y, 0.15, pale)
      if (h < 8) hood(f, x, y, h, r)
      else lintel(f, x, h, r)
    }
    wall(last, y, w, h, brick)
    prev = h
  }
  wall(0, prev, w, fit.eave, brick)
}

// The long centre balconies have straight rails. The short rails turn back
// toward the jamb on a curve; split them at the diagonal crossings.
function rail({ face, box }, x, h, r, out, bowed) {
  const n = bowed ? 8 : 14
  const depth = u => out - (bowed ? 0.36 * u * u : 0)
  const point = (u, y, z = 0) => [x + u * r, h + y, depth(u) + z]
  for (let i = 0; i < n; i++) {
    const a = i * 2 / n - 1, b = (i + 1) * 2 / n - 1
    for (const y of [0, -0.185]) face([point(a, y), point(b, y), [x + b * r, h + y, 0], [x + a * r, h + y, 0]], stone)
    for (const [l, t, c] of [[-0.185, 0, stone], [0, 0.065, iron], [0.79, 0.825, iron], [0.934, 1, iron]]) {
      face([point(a, l), point(b, l), point(b, t), point(a, t)], c)
    }
    for (const [l, t] of [[0.056, 0.81], [0.81, 0.056]]) {
      face([point(a, l), point(b, t), point(b, t + 0.05), point(a, l + 0.05)], iron)
    }
    if (!(i % 2)) box(x + r * a - 0.021, h, depth(a) - 0.03, x + r * a + 0.021, h + 0.99, depth(a) + 0.03, iron)
  }
  for (const a of [x - r, x + r]) {
    box(a - 0.03, h - 0.184, 0, a + 0.03, h, depth(1), stone)
    box(a - 0.03, h + 0.934, 0, a + 0.03, h + 1, depth(1), iron)
    for (let d = depth(1); d > 0; d -= 0.165) box(a - 0.018, h, d - 0.018, a + 0.018, h + 0.935, d + 0.018, iron)
  }
}

function courses(f, fit) {
  const { box, length: w } = f
  for (const [y, h, z, c] of [[4.35, 4.66, 0.12, pale], [4.66, 4.74, 0.22, stone],
    [13.09, 13.25, 0.1, pale], [13.25, 13.34, 0.19, stone], [15.38, 15.59, 0.13, pale],
    [15.59, 15.9, 0.24, stone], [15.9, 16.22, 0.4, shadow], [16.22, fit.eave, 0.81, stone],
    [fit.eave, 16.69, 0.31, pale], [17.55, fit.rail, 0.33, stone]]) box(0, y, -0.04, w, h, z, c)
  for (let i = 0; i < 38; i++) {
    const x = (i + 0.5) * w / 38
    box(x - 0.095, 15.89, 0.37, x + 0.095, 16.22, 0.69, pale)
  }
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * w / 5
    box(x - 0.31, 16.69, -0.08, x + 0.31, 17.55, 0.3, pale)
    for (const j of [-3, -2, -1, 1, 2, 3]) {
      const c = x + Math.sign(j) * (0.23 + 0.35 * Math.abs(j))
      for (const [lo, hi, r] of [[16.69, 16.83, 0.129], [16.83, 17.12, 0.093], [17.12, 17.42, 0.056], [17.42, 17.55, 0.115]]) {
        box(c - r, lo, 0.106 - r, c + r, hi, 0.106 + r, pale)
      }
    }
  }
  for (const i of [0, 1, 3, 4]) rail(f, fit.axes[i], 4.74, 0.978, 0.646, true)
  rail(f, 7.57, 4.74, 1.8, 1.52, false)
  rail(f, 7.57, 9.73, 1.42, 1.10, false)
  // Shadow lines of the pale meander band beneath the iron rail.
  for (let i = 0; i < 49; i++) {
    const x = 0.16 + (w - 0.32) * i / 48
    box(x - 0.11, 4.41, 0.119, x + 0.11, 4.6, 0.14, shadow)
    box(x - 0.078, 4.44, 0.139, x + 0.078, 4.57, 0.165, pale)
    box(x - 0.04, 4.48, 0.164, x + 0.125, 4.52, 0.178, shadow)
  }
  box(5.92, 4.22, 0, 9.22, 4.55, 1.43, stone)
  box(7.36, 4.19, 1.41, 7.78, 4.585, 1.51, pale)
  for (const x of [7.49, 7.605]) box(x, 4.29, 1.51, x + 0.035, 4.49, 1.53, shadow)
  for (const x of [6.16, 8.98]) {
    box(x - 0.17, 3.97, 0, x + 0.17, 4.22, 0.95, pale)
    box(x - 0.2, 4.10, 0.94, x + 0.2, 4.22, 1.22, pale)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  windows(f, fit)
  courses(f, fit)
}
