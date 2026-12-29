import { rowFrame } from './row-frame.js'

const brick = 0x875449, stone = 0xd4c6ad, cream = 0xf3e6cd, joint = 0xb3a38e
const slate = 0x59616a, dark = 0x333138, shade = 0x807469, blue = 0x364365
const red = 0xb4282b, oxblood = 0x741923, bronze = 0x847048

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// d runs down West 93rd. Carry the two map tapers through the eaves and
// keep the narrow low roof behind the south transept, not at nave height.
function shell({ face, box, length: w }) {
  const left = d => -0.246544 * d / 29.979762
  const right = d => w + 0.147927 * d / 30.201651
  const rear = x => 29.979762 + 0.221889 * (x + 0.246544) / 17.011542
  const back = x => [x, rear(x)]
  const p = ([x, d], y) => [x, y, -d]
  const wall = (a, b, y, h) => face([p(a, -1.3), p(b, -1.3), p(b, h), p(a, y)], brick, 0, 0.76)
  const nave = [[0, 15.45], [2.05, 15.45], [5.8, 19.12], [11.16, 14.08], [11.93, 14.08]]
  for (let i = 1; i < nave.length; i++) {
    const [x, y] = nave[i - 1], [X, Y] = nave[i], a = i === 1 ? [-0.246544, 29.979762] : back(x), b = back(X)
    wall(a, b, y, Y)
    face([[x, y, -0.22], [X, Y, -0.22], p(b, Y), p(a, y)], slate)
  }
  wall([0, 0], [left(29.979762), 29.979762], 15.45, 15.45)
  wall([11.93, 0], back(11.93), 14.08, 14.08)
  box(5.71, 18.96, -30.054, 5.89, 19.21, -0.24, slate)
  box(0.36, 15.32, -29.96, 2.1, 20.1, -28.89, brick)
  box(0.32, 20.02, -29.99, 2.14, 20.17, -28.85, joint)
  const aisle = x => 11.22 - 0.214 * x
  for (const [a, b, y, h] of [[0, 2.985, 11.59, 14.1], [2.985, 6, 14.1, 11.57], [6, 25.15, 0, 0], [25.15, 30.201651, 12.45, 12.45]]) {
    const r = right(a), R = right(b), Y = y || aisle(r), H = h || aisle(R)
    const A = p([11.93, a], y || aisle(11.93)), B = p([11.93, b > 30 ? rear(11.93) : b], h || aisle(11.93))
    face([A, p([r, a], Y), p([R, b], H), B], slate)
    if (a >= 6) wall([r, a], [R, b], Y, H)
    if (b === 6 || b > 30) wall([11.93, -B[2]], [R, b], h, H)
    if (a === 25.15) wall([11.93, a], [r, a], y, Y)
  }
  // Broadway gable rises above the scanned slopes. Its back is visible from above.
  for (const s of [-1, 1]) {
    const at = (y, z) => [5.84 + s * (20.04 - y) * 0.997, y, z]
    face([at(16.2, 0), [5.84, 16.2, 0], at(20.04, 0)], brick)
    const edge = 5.84 + s * 2.67
    face([at(14.2, 0), [edge, 14.2, 0], [edge, 16.2, 0], at(16.2, 0)], brick)
    face([at(14.2, -0.39), [5.84, 14.2, -0.39], at(20.04, -0.39)], brick)
    face([at(14.2, 0.08), at(20.04, 0.08), at(20.04, -0.39), at(14.2, -0.39)], stone)
    const inset = y => [at(y, 0)[0] - s * 0.22, y, 0.08]
    face([at(14.2, 0.08), inset(14.2), inset(19.8), at(19.8, 0.08)], cream)
  }
  box(0.01, 11.49, -0.69, 11.93, 15.48, -0.48, brick)
  box(0.01, 13.98, -0.57, 1.41, 15.45, 0.12, stone)
  box(11.44, 13.04, -0.56, 11.93, 14.08, 0.012, brick)
}

function stroke({ face }, x, y, u, v, z, width, col) {
  const t = width / (2 * Math.hypot(x - u, y - v)), a = t * (y - v), b = t * (u - x)
  face([[x - a, y - b, z], [u - a, v - b, z], [u + a, v + b, z], [x + a, y + b, z]], col)
}

function medallion({ face }, x, y, r, z) {
  const p = (i, k) => [x + r * k * Math.cos(i * Math.PI / 10), y + r * k * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) {
    face([p(i, 1), p(i + 1, 1), p(i + 1, 0.82), p(i, 0.82)], cream)
    face([p(i, 0.82), p(i + 1, 0.82), [x, y, z]], dark)
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    face([[x, y, z + 0.014], [x + s * r * 0.17, y + t * r * 0.56, z + 0.014], [x + s * r * 0.52, y + t * r * 0.52, z + 0.014], [x + s * r * 0.56, y + t * r * 0.17, z + 0.014]], joint)
  }
}

function cross({ box }, x, y, z, h) {
  const t = h * 0.075
  box(x - t, y, z - t, x + t, y + h, z + t, joint)
  box(x - 4 * t, y + h * 0.59, z - t, x + 4 * t, y + h * 0.73, z + t, stone)
  for (const a of [-4, 4]) box(x + (a - 0.69) * t, y + h * 0.544, z - 1.2 * t, x + (a + 0.69) * t, y + h * 0.776, z + 1.2 * t, stone)
  box(x - 1.42 * t, y + h * 0.9, z - 1.2 * t, x + 1.42 * t, y + h, z + 1.2 * t, cream)
}

function pinnacle(f, x, r, y, h, z, back) {
  const { face, box } = f
  box(x - r - 0.052, y - 0.088, back, x + r + 0.052, y + 0.043, z + 0.055, cream)
  for (const d of [back, z]) face([[x - r, y, d], [x + r, y, d], [x, y + h, d]], joint)
  for (const s of [-1, 1]) {
    const u = x + s * r
    face([[u, y, back], [u, y, z], [x, y + h, z], [x, y + h, back]], stone, 0, 0.96 + s * 0.08)
    stroke(f, u, y, x, y + h, z + 0.015, 0.067, cream)
    face([[u - s * 0.107, y + 0.084, z + 0.025], [x, y + h * 0.34, z + 0.025], [x, y + 0.084, z + 0.025]], shade)
    stroke(f, x + s * r * 0.33, y + 0.072, x + s * r * 0.33, y + h * 0.24, z + 0.04, 0.082, stone)
  }
  medallion(f, x, y + h * 0.48, r * 0.402, z + 0.038)
}

function pier(f, x, r, y, n = 2) {
  const { box } = f
  box(x - r, -1.31, -0.67, x + r, y, 0.402, stone)
  for (const [l, h, z] of [[1, 1.17, 0.53], [2.5, 2.65, 0.494], [y - 0.23, y - 0.11, 0.46]]) {
    box(x - r - 0.05, l, -0.74, x + r + 0.05, h, z, cream)
  }
  for (let i = 1; i < y - 0.35; i += 0.369) panel(f, x - r, i, x + r, i + 0.012, 0.413, joint)
  for (let i = 0; i < n; i++) {
    const a = x - r + (i + 0.5) * r * 2 / n, w = r / n - 0.055, b = y - (n === 2 ? 4.05 : 1.75)
    panel(f, a - w, b, a + w, y - 0.31, 0.419, shade)
    panel(f, a - w + 0.068, b + 0.079, a + w - 0.045, y - 0.56, 0.427, joint)
    for (const s of [-1, 1]) stroke(f, a + s * w, y - 0.49, a, y - 0.18, 0.447, 0.072, cream)
    box(a - w - 0.037, b, 0.412, a - w + 0.037, y - 0.38, 0.484, cream)
  }
  pinnacle(f, x, r, y, n === 2 ? 2.5 : 1.97, 0.513, -0.83)
}

// The glass and the masonry meet along the same pointed curve. Build the
// voussoirs in profile from back to front, ending with the thin outer lip.
function arch(f, x, r, y, spring, crown, top, door = false, small = false) {
  const { box, face } = f
  const k = small ? 0.53 : 1, depth = small ? -0.217 : -0.37
  const curve = t => Math.sqrt(Math.max(0, 1 - 0.65 * Math.abs(t) - 0.35 * t * t))
  const profile = [[0, depth], [0.088, -0.118], [0.162, -0.061], [0.23, 0.031], [0.29, 0.062], [0.29, 0.146], [0.36, 0.146], [0.36, 0]]
  const part = (t, [w, z]) => [x + (r + k * w) * t, spring + (crown - spring + k * w) * curve(t), z]
  const col = door ? joint : blue
  panel(f, x - r, y, x + r, spring, depth, col, door ? 0 : 9.375)
  const steps = small ? 16 : 32
  for (let i = 0; i < steps; i++) {
    const a = i * 2 / steps - 1, b = a + 2 / steps
    const p = part(a, profile[0]), q = part(b, profile[0])
    face([p, q, [x, spring, depth]], col, door ? 0 : 9.375)
    face([part(a, [0, 0]), part(b, [0, 0]), [q[0], top, 0], [p[0], top, 0]], brick)
    for (let j = 1; j < profile.length; j++) {
      const l = profile[j - 1], h = profile[j]
      face([part(a, l), part(b, l), part(b, h), part(a, h)], [shade, joint, stone, cream, joint, cream, shade][j - 1])
    }
  }
  for (const s of [-1, 1]) {
    const at = x + s * r
    face([[at, y, depth], [at, spring, depth], [at, spring, 0], [at, y, 0]], shade)
    box(at - 0.12 * k, y, depth - 0.012, at + 0.12 * k, spring, 0.12, stone)
    box(at - 0.17 * k, spring - 0.064, -0.072, at + 0.39 * k, spring + 0.044, 0.212, cream)
  }
  box(x - r - 0.19 * k, y - 0.104, depth - 0.012, x + r + 0.19 * k, y + 0.035, 0.158, cream)
  if (door) return
  for (let j = 1; j < 3; j++) {
    const a = x + r * (2 * j / 3 - 1), h = spring + (crown - spring) * curve(1 / 3)
    box(a - 0.131 * k, y, depth - 0.01, a + 0.131 * k, h + 0.047, -0.049, stone)
    box(a - 0.078 * k, y, depth, a + 0.078 * k, h + 0.047, -0.019, cream)
  }
  // Dark bars and muted pieces of blue and violet, not a figurative reading.
  for (let j = 0; j < 3; j++) {
    const a = x - r + (j + 0.5) * 2 * r / 3, w = r / 3 - 0.1 * k
    const limit = spring + (crown - spring) * curve((Math.abs(a - x) + w) / r)
    for (let i = 0; i < 6; i++) {
      const h = y + 0.105 + i * (limit - y - 0.1) / 6
      panel(f, a - w, h, a + w, h + 0.038, depth + 0.016, dark)
      const t = (limit - y - 0.1) / 12
      const u = a + (i % 2 ? 0.062 : -0.062)
      face([[u, h + 0.055, depth + 0.021], [u + w * 0.47, h + t, depth + 0.021], [u, h + 2 * t - 0.044, depth + 0.021], [u - w * 0.47, h + t, depth + 0.021]], (i + j) % 2 ? 0x525670 : 0x436074, 9.375)
    }
  }
}

function plaque(f, x, y, z) {
  f.box(x - 0.447, y, z, x + 0.447, y + 1.33, z + 0.134, dark)
  panel(f, x - 0.316, y + 0.147, x + 0.316, y + 1.159, z + 0.148, 0xa79d8e)
  f.face([[x - 0.546, y + 1.34, z + 0.175], [x + 0.546, y + 1.34, z + 0.175], [x, y + 1.584, z + 0.175]], dark)
}

function doors(f, x, y, w, h, z) {
  const { box } = f
  box(x - w, y, z - 0.14, x + w, y + h, z, oxblood)
  for (let i = 0; i < 4; i++) {
    const a = x + (i - 1.5) * w / 2, r = w * 0.25 - 0.039
    box(a - r, y + 0.08, z - 0.01, a + r, y + h - 0.07, z + 0.026, red)
    for (const t of [0.082, 0.44, 0.774]) panel(f, a - r + 0.047, y + t * h, a + r - 0.047, y + (t + (t > 0.7 ? 0.144 : 0.26)) * h, z + 0.037, 0x98201f)
  }
  for (const s of [-1, 1]) box(x + s * 0.071 - 0.021, y + 0.85, z, x + s * 0.071 + 0.021, y + 1.23, z + 0.12, bronze)
}

function entrance(f) {
  const { box, face } = f
  const x = 5.78
  arch(f, x, 1.3, 1.06, 3.74, 5.92, 6.4, true)
  doors(f, x, 1.05, 1.05, 2.72, -0.224)
  cross(f, x, 6.162, 0.149, 0.57)
  for (const s of [-1, 1]) {
    const u = x + s * 1.785
    box(u - 0.417, 1.1, -0.15, u + 0.417, 3.745, 0.145, stone)
    panel(f, u - 0.239, 2.293, u + 0.239, 3.483, 0.16, shade)
    box(u - 0.497, 3.64, -0.061, u + 0.497, 3.778, 0.292, cream)
    box(u - 0.073, 3.786, 0.012, u + 0.073, 6.147, 0.206, cream)
    const a = x + s * 1.23
    box(a - 0.14, 1.015, -0.368, a + 0.14, 3.74, 0.253, cream)
    box(a - 0.51, 3.697, -0.414, a + 0.51, 3.817, 0.288, cream)
    for (let i = 0; i < 5; i++) {
      const u = x + s * (0.174 + i * 0.358), y = i < 4 ? 6.381 - i * 0.365 : 3.822
      box(u - 0.059, y, -0.027, u + 0.059, 7.467, 0.107, stone)
      stroke(f, u - 0.157, 7.252, u, 7.461, 0.127, 0.06, cream)
      stroke(f, u + 0.157, 7.252, u, 7.461, 0.127, 0.06, cream)
    }
  }
  for (let i = 0; i < 6; i++) box(3.81, -0.101, 0.001 + i * 0.277, 7.75, 1.06 - i * 0.176, 0.281 + i * 0.277, joint)
  for (const u of [4.09, 5.78, 7.47]) {
    for (let i = 0; i < 3; i++) {
      const z = 0.174 + i * 0.688
      box(u - 0.023, 0.085, z - 0.022, u + 0.023, 1.98 - i * 0.44, z + 0.022, dark)
    }
    for (const s of [-1, 1]) {
      const side = u + s * 0.024
      face([[side, 1.94, 0.115], [side, 2.003, 0.115], [side, 1.029, 1.643], [side, 0.964, 1.643]], dark)
    }
    face([[u - 0.024, 2.003, 0.115], [u + 0.024, 2.003, 0.115], [u + 0.024, 1.029, 1.643], [u - 0.024, 1.029, 1.643]], dark)
  }
}

function broadway(f) {
  const {box, length: w} = f
  for (const [l, r] of [[0, 4.48], [7.08, 11.93]]) panel(f, l, -1.3, r, 7.56, 0, brick)
  panel(f, 4.48, -1.3, 7.08, 1.06, 0, joint)
  panel(f, 4.48, 6.4, 7.08, 7.56, 0, joint)
  for (const [l, r] of [[0, 3.33], [8.31, 11.93]]) panel(f, l, 7.56, r, 14.2, 0, brick)
  for (const [l, r] of [[3.17, 3.33], [8.31, 8.51]]) panel(f, l, 14.2, r, 16.2, 0, brick)
  for (const [l, r] of [[11.93, 12.62], [14.72, w]]) panel(f, l, -1.3, r, 12.85, 0, brick)
  panel(f, 12.62, -1.3, 14.72, 7.56, 0, brick)
  for (const [l, r] of [[0, 4.48], [7.08, w]]) {
    box(l, -1.28, -0.129, r, 1.585, 0.037, stone)
    box(l, 0.997, -0.17, r, 1.134, 0.093, joint)
    box(l, 3.62, -0.065, r, 3.824, 0.039, stone)
  }
  for (const [l, r] of [[1.05, 3.33], [8.31, 9.97], [11.04, 12.62], [14.72, w]]) {
    for (const y of [7.447, 11.395, 12.013]) panel(f, l, y, r, y + 0.253, 0.025, stone)
    if (l < 10) panel(f, l, 14.214, r, 14.481, 0.031, stone)
    if (l < 10) box(l, 6.108, -0.025, r, 6.245, 0.151, stone)
  }
  for (const [l, r, y] of [[2.28, 9.36, 16.26], [2.9, 8.78, 16.847], [4.32, 7.36, 18.295]]) {
    panel(f, l, y, r, y + 0.264, 0.028, stone)
  }
  box(5.433, 16.842, -0.096, 6.235, 18.53, 0.144, cream)
  panel(f, 5.541, 16.991, 6.112, 18.394, 0.153, dark)
  box(5.587, 19.43, -0.355, 6.086, 20.115, 0.18, joint)
  cross(f, 5.84, 20.01, 0.018, 1.133)
  for (const x of [2.416, 9.165]) {
    for (const y of [5.148, 13.07]) {
      panel(f, x - 0.245, y - 0.245, x + 0.245, y + 0.245, 0.033, stone)
      if (x > 9 && y < 6) panel(f, x - 0.208, y - 0.208, x + 0.208, y + 0.208, 0.045, dark)
      else medallion(f, x, y, 0.239, 0.051)
    }
    plaque(f, x, 1.917, 0.044)
    box(x - 0.058, 3.739, 0.017, x + 0.058, 4.222, 0.192, cream)
  }
  arch(f, 5.82, 2.49, 7.56, 12.07, 15.79, 16.2)
  entrance(f)
  pier(f, 0.72, 0.72, 15.84)
  pier(f, 10.68, 0.88, 15.98)
  for (const x of [10.516, 10.844]) for (const y of [1.931, 2.251]) {
    panel(f, x - 0.144, y - 0.14, x + 0.144, y + 0.14, 0.427, shade)
    medallion(f, x, y, 0.135, 0.444)
  }
  // One more pointed light over two low openings beside the south pier.
  for (const y of [5.991, 8.644, 9.44]) panel(f, 11.56, y, 12.64, y + 0.188, 0.055, stone)
  box(11.43, 12.716, -0.48, w, 12.909, 0.086, stone)
  box(13.247, 12.05, -0.294, 13.725, 13.088, 0.122, joint)
  for (const x of [12.94, 14.02]) {
    box(x - 0.48, 1.655, -0.101, x + 0.48, 2.983, 0.082, stone)
    panel(f, x - 0.379, 1.842, x + 0.379, 2.821, 0.094, dark)
    box(x - 0.462, 5.977, -0.214, x + 0.462, 7.56, 0.154, cream)
    for (const u of [x - 0.218, x + 0.218]) panel(f, u - 0.153, 6.24, u + 0.153, 7.399, 0.163, shade)
  }
  arch(f, 13.67, 1.05, 7.56, 9.1, 10.75, 12.85, false, true)
  pier(f, 15.69, 0.75, 7.42, 5)
  plaque(f, 15.69, 1.896, 0.429)
}

function transept(f) {
  const { face, box } = f
  panel(f, 0, -1.3, 6, 11.61, -0.36, brick)
  panel(f, 0, 0, 6, 1.38, 0, stone)
  panel(f, 0, 1.38, 6, 7.3, 0, brick)
  for (const a of [0, 5.13]) {
    box(a, -1.274, -0.765, a + 0.87, 12.803, 0.12, stone)
    box(a - 0.025, 12.638, -1.22, a + 0.9, 12.859, 0.14, cream)
    pinnacle(f, a + 0.435, 0.433, 12.8, 1.804, 0.148, -1.122)
  }
  for (const x of [1.638, 2.996, 4.354]) {
    const r = 0.565
    arch(f, x, r, 7.3, 10.325, 11.626, 11.98, false, true)
    for (const a of [x - 0.692, x + r]) panel(f, a, 7.3, a + 0.127, 11.98, 0, stone)
  }
  panel(f, 0.835, 11.98, 5.158, 12.266, 0, stone)
  face([[0.84, 12.266, 0], [5.159, 12.266, 0], [2.985, 14.235, 0]], brick)
  for (const s of [-1, 1]) stroke(f, 2.985 + s * 2.22, 12.092, 2.985, 14.235, 0.076, 0.199, cream)
  medallion(f, 2.985, 12.507, 0.371, 0.055)
  cross(f, 2.985, 14.103, 0.025, 1.01)
  box(1.339, 0.081, -0.195, 4.54, 3.21, 0.134, stone)
  doors(f, 2.985, 0.241, 1.259, 2.781, 0.205)
  box(1.18, 0, -0.21, 4.72, 0.247, 0.48, joint)
  for (const y of [3.519, 6.966]) box(0.13, y, -0.062, 5.81, y + 0.21, 0.141, cream)
  box(0.914, 5.627, -0.066, 5.022, 7.161, 0.04, stone)
  // The 2010 view only gives the outline beyond the transept.
  box(6, 0.7, -0.12, 25.15, 0.994, 0.048, stone)
  box(6, 7.568, -0.082, 25.15, 7.719, 0.054, stone)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  broadway(f)
  transept(rowFrame(batch, ring[1], ring[2], -0.68))
}
