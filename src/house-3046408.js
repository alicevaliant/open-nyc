import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0xaa5e4b, rust = 0x884437, stone = 0xd6c4ac, worn = 0xb29c84,
  light = 0xe4d7c5, sash = 0x414955, glass = 0x798688, bronze = 0x352f2b,
  iron = 0x25242a, dark = 0x504339, slate = 0x96938b

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// A white reveal around the dark metal inner frame. Each sash has
// its own lip; the broad lights have a heavier centre stile.
function windowBay(f, l, r, y, h, pair, low = false) {
  const { face, box } = f
  const back = -0.183
  for (const x of [l, r]) {
    face([[x, y, back], [x, h, back], [x, h, 0], [x, y, 0]], low ? worn : rust, 0, 0.64)
  }
  face([[l, h, 0], [r, h, 0], [r, h, back], [l, h, back]], dark)
  panel(f, l, y, r, h, back, sash)
  const n = pair ? 2 : 1, w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const a = l + i * w
    panel(f, a + 0.088, y + 0.08, a + w - 0.088, h - 0.115, -0.163, low ? 0x37373b : glass, 9.375)
    for (const x of [a + 0.024, a + w - 0.06]) box(x, y, back, x + 0.036, h, -0.093, sash)
    if (!low) panel(f, a + 0.09, y + 0.108, a + w - 0.09, y + 0.14, -0.14, 0x899398)
    if (low) for (let j = 1; j < 9; j++) {
      const x = a + w * j / 9
      panel(f, x, y, x + 0.02, h, -0.074, iron)
    }
  }
  box(l - 0.115, y - 0.145, back, r + 0.115, y, low ? 0.128 : 0.264, stone)
  if (!low) box(l, h - 0.05, back, r, h + 0.025, 0.075, dark)
}

function pilaster(f, x) {
  const { box } = f
  box(x - 0.24, 3.47, -0.03, x + 0.24, 6.18, 0.185, stone)
  for (const edge of [x - 0.164, x + 0.092]) {
    box(edge, 3.76, 0.168, edge + 0.072, 5.84, 0.215, light)
  }
  for (const [y, h, w, d, c] of [[3.325, 3.47, 0.294, 0.29, worn], [3.47, 3.66, 0.329, 0.363, light],
    [3.66, 3.75, 0.255, 0.23, worn], [5.83, 5.985, 0.27, 0.25, stone],
    [5.985, 6.052, 0.295, 0.284, worn], [6.052, 6.20, 0.32, 0.316, light]]) {
    box(x - w, y, -0.008, x + w, h, d, c)
  }
  for (const u of [-0.163, 0.163]) {
    box(x + u - 0.058, 5.765, 0.212, x + u + 0.058, 5.91, 0.268, worn)
  }
}

function cornice(f, front) {
  const { length, box } = f
  for (const [y, h, z, over, c] of [[6.15, 6.31, 0.156, 0.062, stone], [6.31, 6.424, 0.198, 0.09, light],
    [6.424, 6.56, 0.097, 0.043, stone], [6.56, 6.627, 0.165, 0.07, worn],
    [7.065, 7.142, 0.222, 0.11, worn], [7.142, 7.274, 0.291, 0.18, stone],
    [7.487, 7.567, 0.542, 0.28, dark], [7.567, 7.634, 0.615, 0.31, worn],
    [7.634, 7.774, 0.69, 0.37, light], [7.774, 7.87, 0.406, 0.24, worn],
    [7.87, 8.345, 0.085, 0.045, stone], [8.345, 8.473, 0.145, 0.075, light],
    [8.473, 8.577, 0.105, 0.06, worn]]) {
    box(-over, y, -0.018, length + over, h, z, c)
  }
  const n = Math.round(length / 0.397)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * length / n
    box(x - 0.101, 7.271, -0.02, x + 0.101, 7.494, 0.432, stone)
    box(x - 0.119, 7.427, 0.02, x + 0.119, 7.494, 0.484, light)
  }
  for (let i = 0; i < length; i += 0.097) {
    if (!front || i < 8.27 || i > 16.9) panel(f, i, 6.627, i + 0.025, 7.06, 0.016, rust)
  }
}

function wall(f, lights, basement, front = false) {
  const { length, box } = f
  const spans = front ? [[0, 11.77], [13.51, length]] : [[0, length]]
  for (const [l, r] of spans) {
    panel(f, l, -1.33, r, 0.36, 0, worn)
    let edge = l
    for (const [x, X] of basement) {
      if (x < l || X > r) continue
      panel(f, edge, 0.36, x, 1.31, 0, stone)
      windowBay(f, x, X, 0.36, 1.31, false, true)
      edge = X
    }
    panel(f, edge, 0.36, r, 1.31, 0, stone)
    panel(f, l, 1.31, r, 1.81, 0, stone)
    box(l, 1.744, -0.02, r, 1.825, 0.061, light)
    panel(f, l, 1.81, r, 3.66, 0, brick)
  }
  const head = front ? 6.05 : 5.888
  let edge = 0
  for (const [x, X, pair, trim] of lights) {
    panel(f, edge, 3.66, x, head, 0, brick)
    windowBay(f, x, X, 3.66, head, pair)
    if (trim) {
      pilaster(f, x - 0.266)
      pilaster(f, X + 0.266)
      box(x - 0.4, 3.455, -0.055, X + 0.4, 3.627, 0.303, stone)
    }
    edge = X
  }
  panel(f, edge, 3.66, length, head, 0, brick)
  panel(f, 0, head, length, 8.57, 0, brick)
  cornice(f, front)
}

function cartouche({ face }, x, y, w, h, z) {
  const edge = (i, r, d) => [x + w * r * Math.cos(i * Math.PI / 12), y + h * r * Math.sin(i * Math.PI / 12), z + d]
  for (let i = 0; i < 24; i++) {
    const p = (r, d, s, t, c) => face([edge(i, r, d), edge(i + 1, r, d), edge(i + 1, s, t), edge(i, s, t)], c)
    p(1, -0.061, 0.945, 0.035, stone)
    p(0.945, 0.035, 0.8, 0.091, light)
    p(0.8, 0.091, 0.734, 0.024, worn)
    face([edge(i, 0.734, 0.024), edge(i + 1, 0.734, 0.024), [x, y, z + 0.037]], stone)
  }
}

function pier({ box, face }, x) {
  for (const [y, h, w, c] of [[-0.47, 0.74, 0.57, stone], [0.74, 0.855, 0.63, light],
    [0.855, 1.205, 0.493, worn], [1.205, 1.39, 0.558, stone], [1.39, 1.61, 0.487, worn],
    [1.61, 1.734, 0.524, light], [3.04, 3.147, 0.353, light], [3.147, 3.27, 0.317, stone]]) {
    box(x - w, y, 1.31 - w, x + w, h, 1.31 + w, c)
  }
  const rim = (w, y) => [[x - w, y, 1.31 - w], [x + w, y, 1.31 - w], [x + w, y, 1.31 + w], [x - w, y, 1.31 + w]]
  const b = rim(0.455, 1.734), t = rim(0.255, 3.04)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([b[i], b[j], t[j], t[i]], stone, 0, i === 2 ? 1 : 0.83)
  }
  for (let i = -5; i <= 5; i++) box(x + i * 0.08, 1.398, 1.78, x + i * 0.08 + 0.034, 1.60, 1.827, stone)
}

function entrance(f) {
  const { box, face } = f
  const x = 12.64
  for (const i of [-1, 1]) {
    const a = x + i * 1.185
    box(a - 0.315, 0.52, -0.31, a + 0.315, 3.795, 0.488, stone)
    box(a - 0.17, 0.65, 0.47, a + 0.17, 3.71, 0.554, light)
    box(a - 0.217, 3.36, 0.43, a + 0.217, 3.595, 0.61, worn)
    pier(f, x + i * 2.93)
  }
  panel(f, 11.77, -0.22, 13.51, 3.74, -0.287, bronze)
  for (const a of [11.86, 12.668]) {
    box(a, 0.634, -0.29, a + 0.764, 2.817, -0.2, dark)
    panel(f, a + 0.06, 0.823, a + 0.7, 2.706, -0.182, 0x394044, 9.375)
    box(a + 0.32, 0.81, -0.2, a + 0.362, 2.707, -0.139, bronze)
    box(a + 0.614, 1.5, -0.2, a + 0.652, 1.971, -0.097, 0xb39355)
  }
  for (let i = 0; i < 6; i++) panel(f, 11.87 + i * 0.264, 2.89, 12.08 + i * 0.264, 3.478, -0.253, 0x384144, 9.375)
  box(11.3, 3.578, -0.33, 13.99, 3.76, 0.603, worn)
  box(11.26, 3.747, -0.275, 14.022, 4.403, 0.588, stone)
  box(11.224, 3.78, 0.56, 14.056, 3.864, 0.674, light)
  // Scrolls flank the large roundel; their crown is clear above the door.
  for (const s of [-1, 1]) {
    face([[x, 4.395, 0.582], [x + s * 1.378, 4.395, 0.582], [x + s * 0.58, 4.803, 0.582], [x, 5.162, 0.582]], stone)
    cartouche(f, x + s * 0.914, 4.253, 0.201, 0.229, 0.629)
  }
  cartouche(f, x, 4.552, 0.581, 0.699, 0.686)
  for (let i = 0; i < 4; i++) box(10.23, -0.42, 0, 15.05, 0.164 * (i + 1), 1.985 - i * 0.349, worn)
  box(10.18, 0.54, -0.30, 15.1, 0.655, 0.54, worn)
}

function signage(f) {
  const { box } = f
  box(8.205, 6.367, -0.024, 16.918, 7.31, 0.246, stone)
  box(8.18, 6.334, 0.135, 16.943, 6.424, 0.355, worn)
  lettering(f, 'BROOKLYN PUBLIC LIBRARY', 12.565, 6.625, 0.267, 7.891, 0.338, 0x87715d, 0.83, 0)
  box(8.228, 7.756, -0.28, 16.952, 8.744, 0.377, stone)
  box(8.164, 8.729, -0.33, 17.016, 8.816, 0.466, light)
  box(10.774, 7.962, 0.359, 14.406, 8.516, 0.413, worn)
  panel(f, 10.832, 8.017, 14.348, 8.457, 0.432, stone)
  lettering(f, 'MACON BRANCH', 12.59, 8.126, 0.452, 3.223, 0.224, 0x927965, 0.8, 0)
  for (const x of [8.525, 14.856]) {
    for (let i = 0; i < 13; i++) panel(f, x + i * 0.147, 8.072, x + i * 0.147 + 0.058, 8.399, 0.391, worn)
  }
  box(17.025, 1.834, -0.016, 18.274, 3.141, 0.089, 0x205859)
  for (const [s, y, w] of [['BROOKLYN', 2.834, 0.956], ['PUBLIC', 2.639, 0.697], ['LIBRARY', 2.444, 0.815]]) {
    lettering(f, s, 17.649, y, 0.118, w, 0.121, 0xe4d29a, 1, 0)
  }
}

function ironwork(f, l, r, z) {
  const { box } = f
  box(l, -0.47, z - 0.18, r, 0.229, z + 0.18, 0xada398)
  for (const y of [0.287, 1.625, 1.817]) box(l, y, z - 0.02, r, y + 0.031, z + 0.02, iron)
  const n = Math.ceil((r - l) / 0.126)
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n
    if (i % 10 === 0 || i === n) box(x - 0.038, 0.229, z - 0.038, x + 0.038, 2.032, z + 0.038, iron)
    else panel(f, x - 0.013, 0.234, x + 0.013, 1.983, z, iron)
  }
}

// Plan points are [x, depth, height]. A shallow crown joins the four
// steep slopes. The narrower Macon Street return has a ridge of its own.
function roof({ face, box }) {
  const p = ([x, d, h]) => [x, h, -d]
  function quad(a, b, c, d, color = slate) {
    face([a, b, c, d].map(p), color, 5)
  }
  function courses(a, b, c, d, color) {
    const mix = (l, r, t) => l.map((x, i) => x + t * (r[i] - x))
    for (let i = 0; i < 22; i++) {
      const t = i / 22, u = t + 0.039, v = (i + 1) / 22
      quad(mix(a, d, t), mix(b, c, t), mix(b, c, u), mix(a, d, u), color)
      quad(mix(a, d, u), mix(b, c, u), mix(b, c, v), mix(a, d, v), 0x726e68)
    }
  }
  const a = [0, 0, 8.57], b = [25.224, 0, 8.57], c = [25.557, 13.245, 8.57], d = [-0.041, 13.765, 8.57]
  const A = [3.23, 3.4, 12.035], B = [21.88, 3.08, 12.035], C = [21.94, 10.23, 12.025], D = [3.23, 10.49, 12.025]
  const near = [24.705, 0, 8.57], far = [24.95, 13.245, 8.57]
  courses(a, near, B, A, 0xafa99d)
  quad(b, c, far, near, worn)
  courses(near, far, C, B, slate)
  quad(far, d, D, C)
  quad(d, a, A, D)
  face([[0, 8.57, 0], [-0.041, 8.57, -13.765], [-0.041, 6.18, -13.765], [0, 6.18, 0]], rust)
  const l = [3.23, 6.93, 12.265], r = [21.91, 6.83, 12.265]
  quad(A, B, r, l, 0x908d89)
  quad(l, r, C, D, 0x8d8b82)
  box(11.98, 12, -10.12, 13.04, 12.995, -9.06, worn)

  const e = [18.32, 12.3, 8.56], j = [24.68, 12.3, 8.56], g = [18.53, 23.57, 8.56], k = [24.48, 23.51, 8.56]
  const h = [21.33, 10.17, 11.82], m = [21.45, 20.57, 11.82]
  quad([0.926, 13.1, 8.04], [18.4, 13, 8.04], [18.4, 13, 8.66], [0.926, 13.1, 8.66], rust)
  quad([0.926, 13.46, 8.48], [18.4, 13.46, 8.48], [18.4, 13.46, 8.02], [0.926, 13.46, 8.02], rust)
  quad([18.32, 13.08, 8.56], g, [18.53, 23.57, 8.01], [18.32, 13.08, 8.01], rust)
  quad(e, g, m, h)
  const J = [24.23, 12.3, 8.56], K = [24.21, 23.51, 8.56]
  quad(k, j, J, K, worn)
  quad(K, J, h, m)
  face([p(g), p(K), p(m)], slate, 5)

  // The lower left addition ends against the adjacent building.
  const head = [-4.84, 7.08, 11.93], tail = [1.76, 7.08, 11.93]
  quad([-4.88, 3.02, 7.05], [0.28, 3.02, 7.05], tail, head)
  face([[0.28, 7.05, -3.02], p(tail), [0.27, 8.44, -10.046], [0.28, 7.05, -10.046]], rust)
  quad(head, tail, [0.27, 10.046, 8.44], [-4.79, 9.96, 8.44])
  face([[-4.88, 7.05, -3.02], p(head), [-4.79, 8.44, -9.96], [-4.81, 7.05, -9.96]], rust)
  quad([-4.913, 0.804, 6.34], [0.146, 0.893, 6.34], [0.28, 3.02, 7.05], [-4.88, 3.02, 7.05])
  quad([0.926, 13.1, 8.04], [18.4, 13, 8.04], [18.321, 19.474, 8.04], [1.356, 19.498, 8.04])
  box(3.12, 7.92, -17.79, 4.22, 9.86, -14.52, 0x8d7c70)
  box(10.94, 7.93, -17.84, 15.42, 10.47, -13.12, 0x847b73)
}

export function draw(batch, { ring }) {
  const edge = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = edge(0), side = edge(1), back = edge(3)
  wall(f, [[2.39, 5.55, true, true], [8.695, 10.19, false, true], [10.877, 14.235, true, false],
    [14.94, 16.394, false, true], [19.373, 22.69, true, true]],
    [[2.58, 3.95], [4.38, 5.75], [19.18, 20.55], [21.14, 22.53]], true)
  wall(side, [[1.433, 2.91, false, false], [4.89, 8.12, true, true], [10.25, 11.72, false, false]],
    [[1.64, 2.87], [5.26, 6.58], [6.98, 8.3], [10.51, 11.81]])
  wall(back, [[4.27, 5.83, false, false], [7.36, 8.93, false, false]], [[4.33, 5.76], [7.43, 8.86]])
  for (const [i, lo, hi] of [[2, 8.57, 8.57], [4, 8.56, 8.56], [5, 8.56, 8.56], [6, 8.04, 8.04],
    [7, 8.04, 8.04], [8, 8.57, 8.57], [9, 8.57, 8.57], [10, 8.44, 8.44], [11, 8.44, 6.34], [13, 8.57, 8.57]]) {
    const { face, length } = edge(i)
    face([[0, -1.33, 0], [length, -1.33, 0], [length, hi, 0], [0, lo, 0]], brick, 0, 0.82)
  }
  const left = edge(12)
  panel(left, 0, -1.33, left.length, 6.34, 0, brick)
  left.box(0, 6.16, -0.14, left.length, 6.34, 0.114, stone)
  left.box(1.42, 1.11, -0.05, 3.71, 3.34, 0.105, stone)
  panel(left, 1.58, 1.27, 3.55, 3.17, 0.12, glass, 9.375)
  left.box(2.52, 1.27, 0.11, 2.61, 3.17, 0.169, sash)
  roof(f)
  entrance(f)
  signage(f)
  ironwork(f, -4.848, 9.63, 1.448)
  ironwork(f, 15.63, 26.722, 1.448)
  ironwork(side, -1.428, 23.57, 1.47)
}
