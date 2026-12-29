import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xc6a99a, shadow = 0x977868, ledge = 0xd6bbae, joint = 0x825f50
const iron = 0x28262c, sash = 0x44383b, pane = 0x627284, oak = 0x5d3021, brass = 0xe1b669

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Below the continuous balcony the horizontal joints deepen and widen.
function wall(f, l, r, y, h) {
  const rusticated = h <= 4.7
  const step = rusticated ? 0.416 : 0.505
  panel(f, l, r, y, h, 0, rusticated ? 0xb28f7e : stone)
  for (let i = Math.ceil(y / step); (i + 0.08) * step < h; i++) {
    const t = i * step
    panel(f, l, r, t, t + (rusticated ? 0.032 : 0.008), 0.006, rusticated ? joint : 0xba9c90)
  }
}

function arch(f, x, a, y, spring, rise, high, depth, color, kind) {
  const { face, box } = f, l = x - a, r = x + a
  for (const u of [l, r]) {
    face([[u, y, 0], [u, spring, 0], [u, spring, -depth], [u, y, -depth]], shadow)
    box(u - 0.038, y, -depth, u + 0.038, spring, 0.037 - depth, sash)
  }
  const edge = (i, z, width = a, height = rise) => [
    x - width * Math.cos(i * Math.PI / 16), spring + height * Math.sin(i * Math.PI / 16), z,
  ]
  for (let i = 0; i < 16; i++) {
    const p = edge(i, 0), q = edge(i + 1, 0)
    face([p, q, [q[0], high, 0], [p[0], high, 0]], y < 1 ? 0xb28f7e : stone)
    face([p, q, edge(i + 1, -depth), edge(i, -depth)], joint)
    face([[p[0], y, -depth], [q[0], y, -depth], edge(i + 1, -depth), edge(i, -depth)], color, kind)
    const s = 0.048 - depth
    face([edge(i, s), edge(i + 1, s), edge(i + 1, s, a - 0.063, rise - 0.057),
      edge(i, s, a - 0.063, rise - 0.057)], sash)
    if (y < 1) {
      face([edge(i, 0.038), edge(i + 1, 0.038), edge(i + 1, 0.038, a + 0.082, rise + 0.082),
        edge(i, 0.038, a + 0.082, rise + 0.082)], ledge)
      face([edge(i, 0, a + 0.082, rise + 0.082), edge(i + 1, 0, a + 0.082, rise + 0.082),
        edge(i + 1, 0.038, a + 0.082, rise + 0.082), edge(i, 0.038, a + 0.082, rise + 0.082)], shadow)
    }
  }
}

function hood({ face, box }, x, y) {
  const curve = (i, dy, z) => [x + i * 0.107, y + dy + 0.157 * (1 - i ** 2 / 49), z]
  for (let i = -7; i < 7; i++) {
    for (const [lo, hi, z, color] of [[0, 0.049, 0.128, joint], [0.049, 0.16, 0.141, stone],
      [0.16, 0.219, 0.206, ledge]]) {
      face([curve(i, lo, z), curve(i + 1, lo, z), curve(i + 1, hi, z), curve(i, hi, z)], color)
      face([curve(i, lo, z), curve(i + 1, lo, z), curve(i + 1, lo, 0), curve(i, lo, 0)], shadow)
    }
    face([curve(i, 0.219, 0.206), curve(i + 1, 0.219, 0.206), curve(i + 1, 0.219, 0), curve(i, 0.219, 0)], ledge)
  }
  for (const side of [-1, 1]) {
    const a = x + side * 0.82
    box(a - 0.073, y, 0, a + 0.073, y + 0.15, 0.145, stone)
    box(a - 0.106, y + 0.15, 0, a + 0.106, y + 0.222, 0.208, ledge)
  }
}

function upper(f) {
  const { box, length: w } = f
  for (const [floor, y, spring, high, xs] of [
    [4.7, 4.796, 7.76, 8.99, [1.29, 4.15, 6.98]],
    [8.99, 9.57, 11.884, 12.87, [1.20, 4.05, 6.938]],
    [12.87, 13.48, 15.45, 16.49, [1.11, 3.98, 6.902]],
  ]) {
    let cursor = 0
    for (const x of xs) {
      const a = 0.648, l = x - a, r = x + a
      wall(f, cursor, l, floor, high)
      wall(f, l, r, floor, y)
      arch(f, x, a, y, spring, 0.184, high, 0.17, pane, x < 5 ? 9.25 : 9.375)
      box(x - 0.043, y, -0.169, x + 0.043, spring + 0.15, -0.102, sash)
      for (let i = 1; i < 4; i++) {
        const m = y + (spring - y) * i / 4, t = i === 2 ? 0.043 : 0.018
        box(l, m - t, -0.164, r, m + t, -0.098, sash)
      }
      box(l - 0.062, y - 0.099, -0.181, r + 0.062, y, 0.122, ledge)
      hood(f, x, spring + 0.226)
      cursor = r
    }
    wall(f, cursor, w, floor, high)
  }
}

function door(f) {
  const { box } = f
  for (const x of [0.756, 1.58]) {
    box(x - 0.395, 0.163, -0.258, x + 0.395, 3.04, -0.209, 0x452622)
    for (const [y, h] of [[0.291, 0.936], [1.063, 2.918]]) {
      box(x - 0.296, y, -0.213, x + 0.296, h, -0.167, oak)
      panel(f, x - 0.239, x + 0.239, y + 0.061, h - 0.061, -0.161, 0x4b251f)
    }
    const u = x < 1 ? 1.079 : 1.259
    box(u - 0.036, 1.05, -0.211, u + 0.036, 1.316, -0.143, brass)
    box(u - 0.021, 1.107, -0.17, u + 0.021, 1.245, -0.074, 0xb58945)
  }
  box(0.33, 2.988, -0.268, 2.01, 3.089, -0.149, oak)
  box(1.12, 3.083, -0.27, 1.218, 4.044, -0.16, oak)
  box(0.272, -0.58, -0.29, 2.068, 0.164, 0.287, shadow)
  // Gilt address in the fanlight.
  const stroke = (x, l, r, y, h) => panel(f, x + l, x + r, 3.281 + y, 3.281 + h, -0.185, brass)
  for (const t of [0, 0.106, 0.213]) stroke(0.765, -0.072, 0.072, t, t + 0.026)
  stroke(0.765, -0.072, -0.043, 0.026, 0.106)
  stroke(0.765, 0.043, 0.072, 0.132, 0.213)
  stroke(1.566, 0.029, 0.056, 0, 0.239)
  stroke(1.566, -0.082, 0.08, 0.064, 0.091)
  stroke(1.566, -0.082, -0.054, 0.091, 0.239)
}

function grilles(f, x, a, spring, rise) {
  const { box } = f
  box(x - 0.063, 0.118, -0.178, x + 0.063, spring + rise - 0.029, -0.103, sash)
  for (const t of [0.61, 1.29, 1.998, 2.54]) {
    box(x - a, t, -0.174, x + a, t + 0.046, -0.112, sash)
  }
  const n = a > 1 ? 8 : 6
  for (let i = 1 - n; i < n; i++) {
    if (!i) continue
    const u = x + a * i / n
    panel(f, u - 0.014, u + 0.014, 0.235, spring + rise * Math.sqrt(1 - (i / n) ** 2), -0.044, iron)
  }
  if (a > 1) {
    const point = (u, i, r) => [u + r * Math.cos(Math.PI * i / 16), 3.061 + r * Math.sin(Math.PI * i / 16), -0.032]
    for (const u of [x - 0.486, x + 0.486]) {
      for (let i = 0; i < 16; i++) {
        f.face([point(u, i, 0.47), point(u, i + 1, 0.47), point(u, i + 1, 0.413), point(u, i, 0.413)], iron)
      }
    }
    const edge = (i) => [x + 0.217 * Math.cos(Math.PI * i / 10), 3.701 + 0.217 * Math.sin(Math.PI * i / 10), -0.029]
    for (let i = 0; i < 20; i++) f.face([[x, 3.701, -0.029], edge(i), edge(i + 1)], iron)
    for (let i = -3; i <= 3; i++) {
      const half = 0.19 - i * i * 0.009, y = 3.693 + i * 0.046
      panel(f, x - half, x + half, y, y + 0.014, -0.021, 0x575056)
    }
  }
  box(x - a, 0.102, -0.18, x + a, 0.188, 0.041, shadow)
}

function entry(f) {
  const { face, box, length: w } = f
  let cursor = 0
  for (const [x, a, spring, rise] of [[1.17, 0.851, 3.183, 0.94], [3.93, 0.789, 3.02, 0.793],
    [7.027, 1.047, 3.003, 1.052]]) {
    wall(f, cursor, x - a, -0.6, 4.7)
    wall(f, x - a, x + a, -0.6, 0.13)
    arch(f, x, a, 0.13, spring, rise, 4.7, x < 2 ? 0.273 : 0.184, x < 2 ? 0x3e2b26 : pane, x < 2 ? 0 : 9.25)
    if (x < 2) door(f)
    else grilles(f, x, a, spring, rise)
    cursor = x + a
  }
  wall(f, cursor, w, -0.6, 4.7)
  face([[3.796, 3.894, 0.068], [4.064, 3.894, 0.068], [4.167, 4.279, 0.042], [3.693, 4.279, 0.042]], ledge)
  for (const t of [1.496, 1.943]) {
    box(2.382, t, 0, 2.997, t + 0.313, 0.052, iron)
    panel(f, 2.416, 2.963, t + 0.033, t + 0.281, 0.062, 0x4e4446)
  }
  for (const x of [0.164, 2.158, 5.819, 8.196]) {
    box(x - 0.107, -0.51, -0.023, x + 0.107, 4.61, 0.11, stone)
    box(x - 0.129, 3.545, -0.015, x + 0.129, 3.739, 0.242, shadow)
    for (let i = 0; i < 5; i++) {
      const t = 3.734 + i * 0.143
      box(x - 0.105, t, 0.094, x + 0.105, t + 0.147, 0.159 + 0.074 * i, ledge)
    }
    box(x - 0.142, 4.448, 0, x + 0.142, 4.569, 0.568, shadow)
  }
  for (const x of [0.17, 2.155]) {
    box(x - 0.054, 2.964, 0.105, x + 0.054, 3.218, 0.216, iron)
    box(x - 0.07, 3.09, 0.156, x + 0.07, 3.284, 0.243, 0xe2d4ad)
    box(x - 0.084, 3.28, 0.139, x + 0.084, 3.349, 0.266, iron)
  }
}

function balcony({ face, box, length: w }) {
  box(0, 4.557, -0.13, w, 4.73, 0.714, shadow)
  box(0, 4.704, -0.147, w, 4.8, 0.776, iron)
  for (const y of [4.8, 5.568]) box(0, y, 0.686, w, y + 0.047, 0.756, iron)
  for (const x of [0.028, w - 0.028]) {
    for (const y of [4.8, 5.568]) box(x - 0.027, y, 0, x + 0.027, y + 0.047, 0.694, iron)
    for (let i = 0; i <= 4; i++) {
      const z = i * 0.173
      box(x - 0.021, 4.84, z, x + 0.021, 5.57, z + 0.039, iron)
    }
  }
  const step = (w - 0.074) / 45
  for (let i = 0; i < 45; i++) {
    const x = 0.037 + (i + 0.5) * step, a = step / 2
    for (const p of [x - a, x + a - 0.023]) panel({ face }, p, p + 0.023, 4.926, 5.486, 0.728, iron)
    for (const side of [-1, 1]) {
      const point = (j, r) => [x + r * Math.cos(j * Math.PI / 7),
        (side > 0 ? 5.486 : 4.926) + side * r * Math.sin(j * Math.PI / 7), 0.728]
      for (let j = 0; j < 7; j++) face([point(j, a), point(j + 1, a), point(j + 1, a - 0.023),
        point(j, a - 0.023)], iron)
    }
  }
}

function crown({ length: w, box }) {
  box(0, 16.454, -0.383, w, 17.141, 0.107, sash)
  for (const [y, z] of [[16.459, 0.163], [16.607, 0.227], [16.901, 0.285], [17.038, 0.396]]) {
    box(0, y, 0, w, y + 0.072, z, iron)
  }
  for (const x of [0.144, 1.894, 3.185, 5.168, 6.338, 8.117]) {
    box(x - 0.088, 16.313, -0.022, x + 0.088, 17.139, 0.316, sash)
    for (const y of [16.489, 16.84, 16.991]) box(x - 0.116, y, 0.228, x + 0.116, y + 0.066, 0.411, iron)
  }
  box(0, 17.106, -0.423, w, 17.245, 0.451, 0x484045, 5)
}

// Four-sided roof cells meet at the mapped notch and the two rear drops.
function plate({ face }, corners, height, start = 0) {
  const points = corners.map(([x, d]) => [x, height, -d])
  face(points, 0x857870, 5)
  for (let i = start; i < 4; i++) {
    const p = points[i], q = points[(i + 1) % 4]
    face([p, q, [q[0], -0.61, q[2]], [p[0], -0.61, p[2]]], shadow)
  }
}

function roofs(f, ring) {
  const [a, b] = ring, scale = (TILE / 4096) ** 2 / f.length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const p = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  const at = ([x, z], [s, t], d) => [x + (d - z) * (s - x) / (t - z), d]
  const right = d => at(p[1], p[2], d), left = d => at(p[6], p[5], d)
  const notch = right(p[6][1]), rear = left(p[2][1])
  plate(f, [p[0], p[1], notch, p[7]], 16.49, 1)
  plate(f, [p[6], notch, right(23.41), left(23.41)], 15.8, 1)
  plate(f, [left(23.41), right(23.41), p[2], rear], 9.66, 1)
  // Exposed front of the low cross-wing starts at the connector, not inside it.
  plate(f, [rear, p[3], p[4], p[5]], 4.27, 1)
  f.face([[p[2][0], 4.27, -p[2][1]], [p[3][0], 4.27, -p[3][1]],
    [p[3][0], -0.61, -p[3][1]], [p[2][0], -0.61, -p[2][1]]], shadow)
  const { box } = f
  // The two high edges flank mixed returns, not one solid rooftop storey.
  box(0.083, 16.456, -12.78, 7.998, 19.18, -6.066, 0x8c796d)
  box(0.212, 19.162, -10.027, 7.478, 22.03, -7.493, 0x99887c, 5)
  box(4.782, 19.149, -12.53, 7.934, 20.874, -10.021, 0x797373, 5)
  box(0.094, 19.163, -7.496, 7.904, 20.31, -6.299, 0x84776e, 5)
  box(0.066, 19.15, -12.73, 0.486, 22.251, -6.082, 0x98837a)
  for (const z of [-12.784, -6.376]) box(0.05, 16.439, z, 7.986, 22.29, z + 0.298, 0x97867b)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roofs(f, ring)
  entry(f)
  upper(f)
  balcony(rowFrame(m, ring[0], ring[1], -0.79))
  crown(f)
}
