import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// Voelker Orth Museum. Local x follows 38th Avenue; positive z faces the street.
const clapboard = 0xe7d6c6, ivory = 0xfff8e8, molding = 0xd1ad8d, shadow = 0x9e8678
const sash = 0xb79c8a, shutter = 0xc3bbae, stone = 0xb3a599, slate = 0x524942
const glass = 0x46514d, lead = 0x9f9179, iron = 0x352f2b, wood = 0x645144

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Sloping courses and rake boards; a and b are [x,y,z].
function band({ face }, a, b, h, color) {
  const up = ([x, y, z]) => [x, y + h, z]
  face([a, b, up(b), up(a)], color)
}

// Row of exposed shingle edges, turning the hip rather than stopping at it.
function hipLaps(f, a, b, peak, rows, color) {
  for (let j = 1; j < rows; j++) {
    const at = p => p.map((v, k) => v + (peak[k] - v) * j / rows)
    band(f, at(a), at(b), 0.033, color)
  }
}

function crossWing(f) {
  const { face, box } = f
  // Hip running out over the side terrace.
  const a = [3.64, 5.75, -3.22], b = [12.04, 5.75, -3.22]
  const c = [12.04, 5.75, -8.116], e = [3.64, 5.75, -8.116]
  const r = [3.64, 8.682, -5.668], t = [10.12, 8.682, -5.668]
  box(3.64, -0.6, -7.83, 11.66, 5.75, -3.365, clapboard)
  // The sunlit cross slope is lighter than the shaded roofs over the windows.
  face([a, b, t, r], slate, 5, 0.64)
  face([b, c, t], wood, 5, 0.5)
  face([c, e, r, t], slate, 5)
  face([a, b, c, e], shadow)
  band(f, a, b, -0.112, wood)
  for (let i = 1; i < 16; i++) {
    const s = i / 16, y = 5.75 + s * 2.932, z = -3.22 - s * 2.448
    band(f, [8.33, y, z], [12.04 - s * 1.92, y, z], 0.033, 0x74655b)
  }
  hipLaps(f, b, c, t, 16, 0x64584e)
  // Rear ridge running perpendicular to the cross wing; hipped at its far end.
  box(5.53, -0.6, -13.34, 9.97, 6.02, -6.13, clapboard)
  const g = [7.736, 8.693, -5.7], h = [7.736, 8.693, -10.84]
  const l = [5.34, 6.81, -5.7], m = [10.132, 6.81, -5.7]
  const n = [5.34, 6.81, -12.73], p = [10.132, 6.81, -12.73]
  const u = [5.34, 5.936, -13.55], v = [10.132, 5.936, -13.55]
  face([l, g, h, n], wood, 5)
  face([g, m, p, h], slate, 5)
  face([n, h, p], slate, 5)
  face([n, p, v, u], slate, 5)
  for (const [i, j, end] of [[l, n, u], [m, p, v]]) {
    band(f, i, j, -0.845, clapboard)
    face([j, end, [j[0], 5.965, j[2]]], clapboard)
  }
  face([l, m, p, n].map(([x, , z]) => [x, 5.965, z]), shadow)
}

function shell(f) {
  const { box, face } = f
  // Left gable penetrates the small flat deck, not a full-width third storey.
  box(-0.044, -0.57, -9.92, 5.46, 5.897, 0, clapboard)
  box(3.56, -0.6, -10.064, 8.322, 7.24, -0.028, clapboard)
  box(3.56, 7.21, -10.173, 8.493, 7.273, 0.066, slate, 5)
  for (const z of [-9.92, 0]) {
    face([[-0.044, 5.895, z], [5.46, 5.895, z], [2.632, 9.007, z]], clapboard)
  }
  const peak = [2.632, 9.007, -10.151], apex = [2.632, 9.007, 0.332]
  for (const edge of [-0.15, 5.414]) {
    const a = [edge, 5.713, 0.332], b = [edge, 5.713, -10.151]
    face([a, apex, peak, b], slate, 5)
    face([[...a.slice(0, 2), 0], [2.632, 9.007, 0], apex, a], shadow)
    for (const [height, depth, color] of [[-0.256, 0.339, molding], [-0.16, 0.362, ivory], [-0.048, 0.39, wood]]) {
      const at = ([x, y]) => [x, y + height, depth]
      band(f, at(a), at(apex), height === -0.256 ? 0.102 : 0.116, color)
    }
    band(f, a, b, -0.122, wood)
    band(f, peak, b, -0.123, molding)
  }
  crossWing(f)
  for (const [h, depth, color] of [[6.94, 0.122, shadow], [7.04, 0.184, clapboard], [7.16, 0.266, molding], [7.238, 0.308, ivory]]) {
    box(4.246, h, -0.18, 8.448, h + 0.08, depth, color)
  }
  // Enclosed porch below the right edge of the upper floor.
  box(7.66, -0.62, -3.49, 11.092, 3.967, 0.064, clapboard)
  const l = [7.65, 3.967, 0.195], r = [11.21, 3.967, 0.195]
  const a = [8.29, 5.024, -3.418], b = [10.154, 5.024, -3.418]
  const c = [11.21, 4.285, -3.418]
  face([l, r, b, a], slate, 5, 0.47)
  face([r, b, c], wood, 5, 0.42)
  face([r, c, [11.21, 3.967, -3.418]], shadow)
  for (let i = 1; i < 12; i++) {
    const t = i / 12, y = 3.967 + 1.057 * t, z = 0.243 - 3.613 * t
    band(f, [8.322, y, z], [11.21 - 1.056 * t, y, z], 0.022, wood)
  }
  for (const [h, depth, color] of [[3.694, 0.139, molding], [3.811, 0.27, clapboard], [3.926, 0.327, ivory]]) {
    box(7.63, h, -0.12, 11.207, h + 0.115, depth, color)
  }
  box(-0.047, -0.59, -0.046, 11.083, 0.717, 0.112, stone)
  for (let h = 0.72; h < 3.8; h += 0.11) rect(f, 0, h, 4.87, h + 0.018, 0.015, shadow)
  box(0, 3.784, -0.04, 7.66, 3.877, 0.123, molding)
  box(8.141, 4.039, -0.09, 8.207, 7.04, 0.124, wood)
  box(0, 0, -0.05, 0.094, 5.69, 0.085, wood)
}

function scales(f) {
  // Four triangles per scallop. Omit the invisible fields behind the sashes.
  for (let j = 0; j < 32; j++) {
    const y = 3.877 + j * 0.153
    for (let x = 0.106 + (j % 2) * 0.086; x < 8.252; x += 0.173) {
      const limit = Math.max(8.91 - 1.185 * Math.abs(x - 2.632), x > 3.6 ? 7 : 5.88)
      if (y + 0.144 > limit) continue
      if (y > 5.25 && y < 6.5 && ((x > 1.84 && x < 3.62) || (x > 5.75 && x < 7.1))) continue
      const z = 0.024, colour = j % 3 ? 0xeee8dc : 0xe9e0d2
      const l = [x - 0.082, y + 0.036, z], r = [x + 0.082, y + 0.036, z]
      f.face([l, [x - 0.039, y, z], [x + 0.039, y, z], r], colour)
      f.face([l, r, [x + 0.082, y + 0.153, z], [x - 0.082, y + 0.153, z]], colour)
    }
  }
}

function rail(f, l, r, y, z, n) {
  const { box } = f
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n, w = i % 9 && i !== n ? 0.021 : 0.051
    box(x - w, y - 0.06, z - w, x + w, y + 0.742, z + w, ivory)
    if (w > 0.04) {
      box(x - 0.067, y + 0.732, z - 0.068, x + 0.067, y + 0.801, z + 0.068, ivory)
      box(x - w, y + 0.8, z - w, x + w, y + 0.898, z + w, clapboard)
    }
  }
  box(l, y + 0.62, z - 0.042, r, y + 0.68, z + 0.042, ivory)
}

function sideTerrace(batch, ring, f) {
  const p = [[9.88, -3.29], [11.207, -3.29], [13.215, -3.55], [14.385, -5.539],
    [12.843, -7.992], [9.832, -7.602]]
  for (let i = 1; i < p.length; i++) {
    const [x, z] = p[i - 1], [u, v] = p[i]
    f.face([[10.5, 4.57, -5.64], [x, 4.57, z], [u, 4.57, v]], slate, 5)
    if (i === 1) {
      band(f, [x, 4.57, z], [u, 4.57, v], -5.15, clapboard)
      continue
    }
    const wall = rowFrame(batch, ring[i], ring[i + 1], -0.68)
    const w = wall.length
    rect(wall, 0, -0.6, w, 4.57, 0, clapboard)
    for (let y = 0.7; y < 4.45; y += 0.135) rect(wall, 0, y, w, y + 0.016, 0.012, shadow)
    wall.box(0, 4.316, -0.068, w, 4.497, 0.116, molding)
    wall.box(0, 4.492, -0.131, w, 4.585, 0.194, ivory)
    wall.box(0, -0.48, -0.027, 0.115, 4.345, 0.069, ivory)
    rail(wall, 0, w - 0.031, 4.574, 0, 13)
  }
}

function leaf(f, x, w, y, h, z, tilt = 0) {
  const edge = (a, b, off) => [x + a * w, b, z + a * tilt + off]
  function panel(a, b, c, d, off, color) {
    f.face([edge(a, b, off), edge(c, b, off), edge(c, d, off), edge(a, d, off)], color)
  }
  // Give the outer edge and the nearly edge-on leaves at the central joint a return.
  panel(0, y, 1, h, 0, ivory)
  panel(0, y, 1, h, -0.04, shutter)
  for (const t of [0, 1]) {
    f.face([edge(t, y, 0), edge(t, h, 0), edge(t, h, -0.04), edge(t, y, -0.04)], molding)
  }
  for (const t of [y, h]) {
    f.face([edge(0, t, 0), edge(1, t, 0), edge(1, t, -0.04), edge(0, t, -0.04)], shutter)
  }
  for (const t of [y + 0.07, (y + h) / 2 + 0.036]) {
    const step = ((h - y) / 2 - 0.109) / 10
    panel(0.094, t, 0.906, t + 10 * step, 0.012, shutter)
    for (let j = 0; j < 10; j++) panel(0.1, t + j * step, 0.9, t + j * step + 0.019, 0.024, 0xafa598)
  }
}

// A high transom, not a second pair of equal-height sashes. The pale field
// drawn back on the right is a change in glass tint, not an opaque curtain.
function gableLight(f) {
  sashFrame(f, 1.887, 5.136, 3.469, 6.862, {
    stiles: [0.056, 0.034, 0.143, sash], rails: [0.089, 0.034, 0.161, sash], at: [6.303], inset: 0.056,
  })
  rect(f, 1.943, 6.392, 3.413, 6.862, 0.058, 0x99a3ad, 9.375)
  for (const [base, h, left, right] of [[5.136, 5.56, 2.94, 3], [5.56, 6.303, 3, 2.615]]) {
    const a = [left, base, 0.058], b = [right, h, 0.058]
    f.face([[1.943, base, 0.058], a, b, [1.943, h, 0.058]], 0x465263, 9.375)
    f.face([a, [3.413, base, 0.058], [3.413, h, 0.058], b], 0xaab4bf, 9.375)
  }
  f.box(1.943, 5.954, 0.052, 3.413, 5.985, 0.107, wood)
}

function upstairs(f) {
  const { box, face } = f
  for (const [x, w, y, h] of [[2.678, 0.791, 5.136, 6.862], [6.394, 0.752, 5.152, 6.739]]) {
    box(x - w - 0.082, y - 0.086, 0.024, x + w + 0.082, y, 0.192, molding)
    box(x - w - 0.094, h, 0.014, x + w + 0.094, h + 0.077, 0.182, molding)
  }
  gableLight(f)
  for (const a of [5.642, 6.394]) {
    const w = 0.752, y = 5.152, h = 6.739
    rect(f, a, y, a + w, y + 0.736, 0.058, 0x657284, 9.375)
    rect(f, a, y + 0.798, a + w, h, 0.058, 0xabb4ba, 9.375)
    sashFrame(f, a, y, a + w, h, {
      stiles: [0.048, 0.041, 0.143, sash], rails: [0.062, 0.055, 0.159, sash], at: [y + 0.736],
    })
  }
  leaf(f, 1.733, 0.737, 5.13, 6.868, 0.183)
  leaf(f, 3.103, 0.68, 5.137, 6.842, 0.174, 0.224)
  for (const sign of [-1, 1]) {
    leaf(f, 6.394 + sign * 0.712, sign * 0.26, 5.118, 6.742, 0.161, 0.07)
    leaf(f, 6.394 + sign * 0.108, -sign * 0.099, 5.118, 6.742, 0.161, 0.251)
  }
  // Short projecting roof over the left sash.
  box(1.625, 6.91, 0, 3.66, 7.065, 0.414, molding)
  face([[1.607, 7.065, 0.47], [3.672, 7.065, 0.47], [3.672, 7.446, 0], [1.607, 7.446, 0]], slate, 5, 0.4)
  for (const z of [0.17, 0.32, 0.465]) {
    const y = 7.446 - z * 0.811
    band(f, [1.607, y, z + 0.022], [3.672, y, z + 0.022], 0.024, iron)
  }
  rail(f, 3.87, 8.241, 7.27, -0.145, 35)
}

function bay(f) {
  const { face } = f
  const rim = [[0.92, 4.061, 0], [1.837, 4.061, 0.933], [3.164, 4.061, 0.933], [4.056, 4.061, 0]]
  const path = [[1.059, 0.023], [1.882, 0.814], [3.073, 0.814], [3.91, 0.023]]
  for (let i = 0; i < 3; i++) {
    const [x, z] = path[i], [u, v] = path[i + 1]
    const point = (t, y, out = 0) => [x + (u - x) * t + (z - v) * out, y, z + (v - z) * t + (u - x) * out]
    function panel(l, y, r, h, out, color, kind = 0) {
      face([point(l, y, out), point(r, y, out), point(r, h, out), point(l, h, out)], color, kind)
    }
    panel(0, -0.55, 1, 4.044, 0, molding)
    panel(0.013, 0.078, 0.987, 1.85, 0.02, clapboard)
    panel(0.038, 1.89, 0.962, 3.794, 0.035, glass, 9.375)
    for (const y of [1.858, 2.824, 3.751]) panel(0, y, 1, y + 0.068, 0.052, sash)
    for (const t of [0, 0.931]) panel(t, 0.2, t + 0.069, 3.901, 0.053, ivory)
    panel(0, 3.887, 1, 4.033, 0.077, molding)
    for (let row = 0; row < 8; row++) {
      for (let j = 0; j < 6; j++) {
        const t = 0.077 + j * 0.14, y = 1.958 + row * 0.22
        for (const s of [-1, 1]) {
          const b = y + 0.11 * (1 + s), a = y + 0.11 * (1 - s)
          face([point(t, a, 0.045), point(t + 0.14, b, 0.045), point(t + 0.14, b + 0.016, 0.045), point(t, a + 0.016, 0.045)], lead)
        }
      }
    }
    const a = rim[i], b = rim[i + 1]
    const peak = [2.443, 4.785, 0]
    face([peak, a, b], slate, 5, i === 1 ? 0.5 : 0.42)
    hipLaps(f, a, b, peak, 6, iron)
    band(f, a, b, -0.08, 0xb8916b)
    panel(0, 3.917, 1, 3.973, 0.088, clapboard)
    face([a, b, point(1, 4.032, 0), point(0, 4.032, 0)], shadow)
  }
  sashFrame(f, 2.133, 1.912, 2.822, 3.797, { stiles: [0.073, 0.84, 0.91, shadow] })
  // The central opening is pinched by two leaves. Each corner folds back
  // onto the splayed light, with a separate outer leaf at the wall.
  for (const sign of [-1, 1]) {
    const [x, z] = path[sign < 0 ? 1 : 2]
    f.box(x - 0.058, 1.895, z, x + 0.058, 3.821, z + 0.157, molding)
    leaf(f, x - sign * 0.01, -sign * 0.276, 1.895, 3.821, z + 0.189, -0.066)
    leaf(f, x + sign * 0.01, sign * 0.224, 1.895, 3.821, z + 0.189, -0.214)
    const [wall] = path[sign < 0 ? 0 : 3]
    f.box(wall - 0.049, 1.895, 0, wall + 0.049, 3.821, 0.147, shadow)
    leaf(f, wall, sign * 0.267, 1.895, 3.821, 0.178, -0.08)
  }
}

function entrance(f) {
  const { box, face } = f
  box(4.818, 0.323, -0.036, 7.57, 3.821, 0.061, ivory)
  for (const [x, w] of [[5.127, 0.111], [5.837, 0.194], [6.532, 0.194], [7.221, 0.111]]) {
    rect(f, x - w, 2.203, x + w, 3.141, 0.086, glass, 9.375)
    for (const a of [x - w - 0.042, x + w]) box(a, 2.16, 0.068, a + 0.042, 3.199, 0.131, clapboard)
    for (const y of [2.16, 3.141]) box(x - w, y, 0.06, x + w, y + 0.043, 0.128, clapboard)
    box(x - w, 1.535, 0.056, x + w, 1.945, 0.108, clapboard)
    box(x - w + 0.024, 1.56, 0.102, x + w - 0.024, 1.927, 0.122, ivory)
  }
  for (const x of [4.81, 5.39, 6.174, 6.986, 7.503]) box(x, 1.36, 0.032, x + 0.068, 3.391, 0.154, ivory)
  box(6.187, 1.822, 0.15, 6.239, 2.436, 0.229, iron)
  for (const x of [5.512, 6.851, 8.363, 9.822]) {
    rect(f, x - 0.603, 3.46, x + 0.603, 3.715, 0.129, glass, 9.375)
    rect(f, x - 0.498, 3.564, x + 0.498, 3.594, 0.148, lead)
    face([[x - 0.14, 3.58, 0.152], [x, 3.495, 0.152], [x + 0.14, 3.58, 0.152], [x, 3.666, 0.152]], 0x719369)
    for (const a of [x - 0.239, x + 0.239]) rect(f, a - 0.038, 3.527, a + 0.038, 3.638, 0.155, ivory)
  }
  for (const x of [7.931, 9.185]) {
    rect(f, x, 2.12, x + 1.239, 3.223, 0.111, glass, 9.375)
    for (let i = 0; i <= 4; i++) {
      const a = x + i * 1.239 / 4, y = 2.12 + i * 1.103 / 4
      box(a - 0.024, 2.12, 0.089, a + 0.024, 3.223, 0.158, sash)
      box(x, y - 0.022, 0.094, x + 1.239, y + 0.022, 0.155, sash)
    }
    for (const t of [x, x + 0.629]) box(t, 1.395, 0.066, t + 0.57, 2.018, 0.115, ivory)
  }
  for (const x of [7.575, 10.729]) box(x, 0.348, 0.03, x + 0.167, 3.75, 0.189, ivory)
  // Entry platform and seven stone treads between the sloping white rails.
  box(4.63, -0.48, -0.082, 7.723, 1.437, 1.074, stone)
  for (let i = 0; i < 7; i++) {
    const z = 1.074 + i * 0.283, h = 1.437 * (7 - i) / 8
    box(4.609, -0.52, z, 7.739, h, z + 0.284, stone)
    box(4.607, h - 0.043, z, 7.741, h, z + 0.308, ivory)
  }
  for (const x of [4.697, 7.648]) {
    for (const z of [0.951, 2.885]) {
      const h = z > 1 ? 1.088 : 2.35
      box(x - 0.063, 0, z - 0.063, x + 0.063, h, z + 0.063, ivory)
      box(x - 0.09, h, z - 0.09, x + 0.09, h + 0.072, z + 0.09, ivory)
    }
    for (const u of [x - 0.043, x + 0.043]) band(f, [u, 2.301, 0.959], [u, 1.042, 2.89], 0.072, ivory)
    face([[x - 0.043, 2.373, 0.959], [x + 0.043, 2.373, 0.959], [x + 0.043, 1.114, 2.89], [x - 0.043, 1.114, 2.89]], ivory)
    box(x - 0.03, -0.45, 3.096, x + 0.03, 2.58, 3.155, iron)
    box(x - 0.094, -0.46, 3.04, x + 0.094, 0.342, 3.215, iron)
    box(x - 0.083, 2.51, 3.037, x + 0.083, 2.758, 3.202, wood)
    box(x - 0.064, 2.55, 3.046, x + 0.064, 2.718, 3.221, ivory)
    box(x - 0.099, 2.756, 3.02, x + 0.099, 2.841, 3.217, iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  scales(f)
  sideTerrace(batch, ring, f)
  upstairs(f)
  bay(f)
  entrance(f)
}
