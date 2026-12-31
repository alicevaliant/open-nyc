import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const brick = 0x944d3c, side = 0x984f40, inset = 0x703d34
const stone = 0xc5b7a5, light = 0xeee0ca, shadow = 0x817365
const metal = 0x736b64, glass = 0x3b4456, dark = 0x29232a

function cross(f, x, y, z, h, color) {
  const w = 0.054 * h
  f.box(x - w, y, z, x + w, y + h, z + w, color)
  f.box(x - 4 * w, y + 0.69 * h, z - 0.01, x + 4 * w, y + 0.78 * h, z + w + 0.01, color)
}

function mass(batch, ring, pine, william, fit) {
  const { length: w, box, face } = william
  const h = fit.roof[2][2]
  // The notch abutting the next lot is in the map, not a symmetric aisle.
  const perimeter = ring.map(([x, z]) => {
    const [a, b] = ring.at(-1)
    const u = ring[0][0] - a, v = ring[0][1] - b
    const k = w / (u * u + v * v)
    return [((x - a) * u + (z - b) * v) * k, h, ((z - b) * u - (x - a) * v) * k]
  })
  for (let i = 1; i < 5; i++) {
    const f = rowFrame(batch, ring[i], ring[i + 1], -0.68)
    panel(f, 0, -0.5, f.length, h, 0, side)
  }
  for (const ids of [[0, 1, 2], [0, 2, 4, 5], [2, 3, 4]]) face(ids.map(i => perimeter[i]), metal, 5)
  // Each transverse section is taken back to the tapering far wall.
  const end = (t) => w + t * (perimeter[1][0] - w) / -perimeter[1][2]
  const back = (t) => t * perimeter[4][0] / -perimeter[4][2]
  const [[l, e], [x, ridge], [r, k]] = fit.gable
  const point = (t, y, front) => [front ? end(t) : back(t), y, -t]
  for (const [a, b] of [[[l, h], [l, e]], [[l, e], [x, ridge]], [[x, ridge], [r, k]], [[r, k], [r, h]]]) {
    const wall = a[0] === b[0]
    face([point(...a, false), point(...a, true), point(...b, true), point(...b, false)],
      wall ? brick : 0x665c55, wall ? 0 : 5)
  }
  for (const front of [true, false]) {
    const base = front ? 15.27 : h
    face([point(l, base, front), point(r, base, front), point(r, k, front), point(l, e, front)], brick)
    face([point(l, e, front), point(r, k, front), point(x, ridge, front)], brick)
  }
  // Flat rear volume with a smaller high patch. No openings visible here.
  const top = fit.roof[4][2]
  for (const [t, u] of [[0, 9.55], [9.55, 0]]) {
    const left = back(t), right = back(u)
    face([[left, h, -t], [6.64, h, -t], [6.64, top, -t], [left, top, -t]], side)
    if (!t) {
      face([[left, top, -t], [6.64, top, -t], [6.64, top, -u], [right, top, -u]], metal, 5)
      face([[left, h, -t], [right, h, -u], [right, top, -u], [left, top, -t]], side)
    }
  }
  face([[6.64, h, 0], [6.64, h, -9.55], [6.64, top, -9.55], [6.64, top, 0]], side)
  box(2.4, top - 0.1, -7.9, 4.4, 25.595, -4.3, metal, 5)
  box(6.64, 19.27, -2.84, w - 0.03, 19.56, -2.22, stone)
  for (const t of [1.48, 3.7, 5.92, 8.14]) {
    const a = w - t
    panel(william, a - 0.53, 15.85, a + 0.53, 17.98, -2.55, stone)
    panel(william, a - 0.42, 15.96, a + 0.42, 17.86, -2.52, glass, 9.375)
    panel(william, a - 0.42, 17.32, a + 0.42, 17.86, -2.5, light)
  }
  const trim = (u, v, y, z, d) => pine.box(u, y, 0, v, z, d, stone)
  trim(2.23, 14.58, 18.61, 19.03, 0.23)
  trim(2, 14.85, 19.03, 19.49, 0.49)
  for (const [a, b] of [[[l, e], [x, ridge]], [[x, ridge], [r, k]]]) {
    const p = ([u, v], dy, z) => [u, v + dy, z]
    for (const [dy, upper, z, color] of [[-0.63, -0.26, 0.24, stone], [-0.26, 0, 0.51, light]]) {
      pine.face([p(a, dy, z), p(b, dy, z), p(b, upper, z), p(a, upper, z)], color)
      for (const y of [dy, upper]) pine.face([p(a, y, -0.04), p(b, y, -0.04), p(b, y, z), p(a, y, z)], shadow)
    }
  }
  cross(pine, x, ridge - 0.04, -0.39, 1.83, shadow)
  for (const t of [3.04, 13.04]) {
    pine.box(t, 15.31, 0, t + 0.78, 18.68, 0.17, inset)
    trim(t - 0.09, t + 0.87, 18.33, 18.67, 0.25)
  }
  // Blank inscription tablet: no legible text reconstructed.
  trim(4.83, 11.39, 15.65, 17.93, 0.094)
  for (const y of [15.67, 17.75]) trim(4.81, 11.41, y, y + 0.16, 0.21)
  for (const j of [4.85, 11.18]) trim(j, j + 0.19, 15.81, 17.76, 0.19)
}

function reveal(f, l, r, y, h, z, color) {
  for (const x of [l, r]) f.face([[x, y, 0], [x, y, z], [x, h, z], [x, h, 0]], color)
  for (const v of [y, h]) f.face([[l, v, 0], [r, v, 0], [r, v, z], [l, v, z]], color)
}

function litArch(f, x, y, spring, r, z, lights) {
  const { face } = f, l = x - r, end = x + r
  panel(f, l, y, end, spring, z, glass, 9.375)
  const arc = (i, d, h) => [x + d * Math.cos(i * Math.PI / 24), spring + d * Math.sin(i * Math.PI / 24), h]
  for (let i = 0; i < 24; i++) {
    face([[x, spring, z], arc(i, r, z), arc(i + 1, r, z)], glass, 9.375)
    face([arc(i, r, z + 0.03), arc(i + 1, r, z + 0.03), arc(i + 1, r + 0.09, z + 0.06), arc(i, r + 0.09, z + 0.06)], stone)
    if (lights === 8) face([arc(i, 0.48, z + 0.05), arc(i + 1, 0.48, z + 0.05),
      arc(i + 1, 0.53, z + 0.05), arc(i, 0.53, z + 0.05)], metal)
    if (i % 4 === 0) face([[x, spring, z + 0.025], arc(i, r, z + 0.025), arc(i + 0.34, r, z + 0.025)], metal)
  }
  for (let i = 0; i <= lights; i++) {
    const u = l + i * 2 * r / lights
    panel(f, u - 0.018, y, u + 0.018, spring, z + 0.026, metal)
  }
  for (let i = 0; i <= 12; i++) {
    const v = y + i * (spring - y) / 12
    panel(f, l, v - 0.02, end, v + 0.025, z + 0.04, i % 3 === 0 ? shadow : metal)
  }
}

function recess(f) {
  const { face, box } = f
  const arc = (i, w, h, z) => [8 + w * Math.cos(i * Math.PI / 32), 10.1 + h * Math.sin(i * Math.PI / 32), z]
  for (let i = 0; i < 32; i++) {
    const a = arc(i, 2.5, 3.45, 0), b = arc(i + 1, 2.5, 3.45, 0)
    face([a, b, [b[0], 14.65, 0], [a[0], 14.65, 0]], brick, brickFace)
    face([a, b, arc(i + 1, 2.5, 3.45, -0.46), arc(i, 2.5, 3.45, -0.46)], inset)
    for (const [w, h, r, k, z, d, c] of [
      // Thin outer brick roll; the broad pale field steps back to a raised inner moulding.
      [2.5, 3.45, 2.5, 3.45, 0, 0.085, inset],
      [2.5, 3.45, 2.79, 3.73, 0.085, 0.085, 0xa65946],
      [2.79, 3.73, 2.85, 3.79, 0.085, 0, 0xb0705e],
      [2.5, 3.45, 2.32, 3.22, -0.46, -0.46, stone],
      [2.32, 3.22, 2.25, 3.14, -0.46, -0.54, shadow],
      [2.25, 3.14, 1.63, 2.24, -0.54, -0.54, stone],
      [1.63, 2.24, 1.51, 2.05, -0.54, -0.46, light],
      [1.51, 2.05, 1.46, 1.92, -0.46, -0.68, shadow],
      [1.46, 1.92, 1.28, 1.63, -0.68, -0.57, stone],
      [1.28, 1.63, 1.14, 1.24, -0.57, -0.71, light],
      [1.14, 1.24, 1.06, 1.06, -0.71, -0.94, shadow],
    ]) face([arc(i, w, h, z), arc(i + 1, w, h, z), arc(i + 1, r, k, d), arc(i, r, k, d)], c)
  }
  for (const i of [0, 32]) face([arc(i, 2.5, 3.45, 0), arc(i, 2.5, 3.45, 0.085),
    arc(i, 2.79, 3.73, 0.085), arc(i, 2.85, 3.79, 0)], inset)
  litArch(f, 8, 4.96, 10.1, 1.06, -0.94, 8)
  for (const x of [5.5, 10.5]) face([[x, 4.96, 0], [x, 10.1, 0], [x, 10.1, -0.6], [x, 4.96, -0.6]], inset)
  for (const l of [5.5, 9.06]) {
    const r = l + 1.44
    panel(f, l, 4.96, r, 10.1, -0.94, shadow)
    for (const u of [l + 0.16, r - 0.47]) {
      box(u, 4.96, -0.96, u + 0.31, 9.97, -0.3, stone)
      box(u - 0.06, 4.96, -0.96, u + 0.37, 5.26, -0.21, light)
      box(u - 0.06, 9.6, -0.96, u + 0.37, 10.01, -0.21, light)
    }
    for (const v of [9.85, 10.12]) box(l - 0.04, v, -0.96, r + 0.04, v + 0.14, -0.095, light)
  }
  box(5.47, 4.77, -1, 10.53, 4.96, 0.09, stone)
  // The console curls out under the tablet. Its two swags sit behind its lip.
  let prev
  for (const [y, r, z] of [[13.45, 0.17, 0.33], [13.58, 0.21, 0.41], [13.72, 0.18, 0.3],
    [14.33, 0.3, 0.58], [14.59, 0.31, 0.6], [14.73, 0.26, 0.46]]) {
    const edge = [[8 - r, y, 0], [8 - r, y, z], [8, y, z + 0.08], [8 + r, y, z], [8 + r, y, 0]]
    if (!prev) {
      face([edge[0], edge[1], edge[3], edge[4]], shadow)
      face([edge[1], edge[2], edge[3]], shadow)
    } else {
      for (let j = 0; j < 4; j++)
        face([prev[j], prev[j + 1], edge[j + 1], edge[j]], [shadow, light, stone, shadow][j])
    }
    prev = edge
  }
  box(7.62, 14.69, 0, 8.38, 14.89, 0.56, stone)
  box(7.48, 14.87, 0, 8.52, 15.11, 0.7, light)
  for (const s of [-1, 1]) {
    const x = 8 + s * 0.94
    box(x - 0.1, 13.87, 0, x + 0.1, 15.11, 0.21, stone)
    let last
    for (const [dx, y] of [[0.18, 14.6], [0.32, 14.23], [0.52, 14.03], [0.74, 14.08], [0.94, 14.42]]) {
      const u = 8 + dx * s, edge = [[u, y + 0.12, 0], [u, y, 0.34], [u, y - 0.19, 0]]
      if (last) for (let j = 0; j < 2; j++)
        face([last[j], edge[j], edge[j + 1], last[j + 1]], j ? shadow : stone)
      last = edge
    }
  }
}

function shaft({ face }, x) {
  const p = (i, y, r) => [x + r * Math.sin(i * Math.PI / 8), y, 0.48 + r * Math.cos(i * Math.PI / 8)]
  const profile = [[0, 0.32], [0.13, 0.32], [0.19, 0.24], [0.25, 0.26], [0.32, 0.22],
    [3.41, 0.19], [3.44, 0.24], [3.52, 0.24], [3.63, 0.29], [3.73, 0.31]]
  for (let i = 0; i < 16; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([p(i, ...a), p(i + 1, ...a), p(i + 1, ...b), p(i, ...b)], j % 2 ? stone : light)
    }
  }
}

// Abstract stone folds and head volumes: group silhouettes, not portrait detail.
function figure(f, x, y, z, h, lean = 0) {
  const p = (i, v, r) => {
    const t = i * Math.PI / 5, fold = i % 2 && v < 0.72 ? 0.78 : 1
    const shift = Math.max(0, v - 0.46) * 0.19
    return [x + h * (fold * r * Math.sin(t) + lean * shift), y + h * v,
      z + h * (fold * r * Math.cos(t) + shift * 0.4)]
  }
  const outline = [[0, 0.158], [0.36, 0.14], [0.55, 0.114], [0.73, 0.151], [0.81, 0.066],
    [0.91, 0.088], [0.98, 0.055]]
  for (let i = 0; i < 10; i++) {
    for (let j = 1; j < outline.length; j++) {
      const a = outline[j - 1], b = outline[j]
      f.face([p(i, ...a), p(i + 1, ...a), p(i + 1, ...b), p(i, ...b)], i % 2 ? light : stone)
    }
    f.face([p(i, 0.98, 0.055), p(i + 1, 0.98, 0.055), p(0, 1, 0)], stone)
  }
}

// The lower figures turn inward. Each wing opens behind the shoulder in a
// curved fan; vary the projection of the ribs rather than drawing feathers.
function kneeling(f, x, s) {
  const root = [x, 5.12, 0.52]
  let prev
  for (const [dx, y, z] of [[0.11, 6.78, 0.4], [0.32, 6.63, 0.53], [0.49, 6.42, 0.59],
    [0.58, 6.08, 0.57], [0.55, 5.69, 0.48], [0.44, 5.39, 0.4], [0.31, 5.17, 0.35]]) {
    const u = x + s * dx
    const edge = [[u, y, z - 0.17], [u, y, z], [u - s * 0.12, y - 0.08, z + 0.07]]
    if (!prev) {
      f.face([root, edge[0], edge[1]], stone)
      f.face([root, edge[1], edge[2]], stone)
    } else {
      f.face([root, prev[0], edge[0]], shadow)
      f.face([prev[0], edge[0], edge[1], prev[1]], stone)
      f.face([prev[1], edge[1], edge[2], prev[2]], light)
      f.face([root, edge[2], prev[2]], stone)
    }
    prev = edge
  }
  f.face([root, prev[0], prev[1]], shadow)
  f.face([root, prev[1], prev[2]], shadow)
  // Long folded train and raised knee at the plinth.
  const hem = [[0.55, 4.91], [0.32, 5.12], [0, 5.29], [-0.24, 5.45], [-0.34, 5.29], [-0.3, 4.91]]
  const pt = (i, z) => [x + s * hem[i][0], hem[i][1], z]
  for (let i = 1; i < hem.length; i++) {
    f.face([pt(i - 1, 0.49), pt(i, 0.49), pt(i, 0.84), pt(i - 1, 0.84)], stone)
    f.face([[x, 5.04, 0.93], pt(i - 1, 0.84), pt(i, 0.84)], i % 2 ? light : stone)
    f.face([[x, 5.04, 0.49], pt(i - 1, 0.49), pt(i, 0.49)], shadow)
  }
  f.face([[x, 5.04, 0.93], pt(5, 0.84), pt(0, 0.84)], stone)
  f.face([[x, 5.04, 0.49], pt(5, 0.49), pt(0, 0.49)], shadow)
  figure(f, x, 5.02, 0.69, 1.2, -s)
  // A bent sleeve reaches inwards from the shoulder.
  const hand = [x - s * 0.54, 5.91, 0.75], elbow = [x - s * 0.21, 5.6, 0.87]
  const shoulder = [x, 5.9, 0.73], cuff = [x - s * 0.32, 5.78, 0.63]
  f.face([shoulder, elbow, hand], stone)
  f.face([cuff, shoulder, hand], light)
  f.face([cuff, hand, elbow], shadow)
  f.face([elbow, cuff, shoulder], stone)
}

function pineFront(f) {
  const { length: w, box } = f
  for (const [l, r] of [[0, 6.7], [9.85, w]]) {
    panel(f, l, -0.5, r, 4.96, 0, brick, brickFace)
    box(l, -0.12, 0, r, 0.56, 0.066, stone)
    box(l, 4.09, 0, r, 4.4, 0.08, stone)
  }
  reveal(f, 6.7, 9.85, 0, 3.63, -0.91, inset)
  panel(f, 6.7, 0, 9.85, 3.63, -0.91, dark)
  panel(f, 6.7, -0.5, 9.85, 0, 0, stone)
  panel(f, 6.7, 3.63, 9.85, 4.96, 0, brick, brickFace)
  for (const u of [5.17, 11.88]) {
    box(u - 0.38, 0.87, 0, u + 0.38, 2.76, 0.12, dark)
    panel(f, u - 0.3, 0.96, u + 0.3, 2.67, 0.13, stone)
    box(u - 0.082, 2.78, 0, u + 0.082, 3.18, 0.23, metal)
    box(u - 0.154, 3.04, 0.13, u + 0.154, 3.38, 0.43, 0xffe0aa, 9.25)
  }
  for (const [l, r] of [[0, 5.5], [10.5, w]]) {
    panel(f, l, 4.96, r, 14.34, 0, brick, brickFace)
    box(l, 5.23, 0, r, 5.32, 0.102, stone)
    for (const h of [13.41, 14.25]) box(l, h, 0, r, h + 0.12, 0.11, stone)
  }
  for (const [l, r] of [[2.6, 5.5], [10.5, 14.41]]) panel(f, l, 14.34, r, 14.65, 0.01, brick, brickFace)
  panel(f, 2.6, 14.65, 14.41, 15.27, 0.01, brick, brickFace)
  box(2.45, 15.09, -0.01, 14.49, 15.27, 0.25, light)
  for (const [a, b] of [[0, 2.6], [14.41, w]]) {
    box(a, 12.915, -0.28, b, 14.34, -0.003, brick)
    box(a, 14.33, -0.3, b, 14.43, 0.12, stone)
  }
  for (const l of [1.99, 14.22]) {
    box(l, 5.34, -0.04, l + 0.59, 14.68, 0.095, side)
    for (let i = 0; i < 5; i++) {
      const a = l + i * 0.07, h = 14.67 + i * 0.103
      box(a, h, 0, l + 0.61, h + 0.103, 0.22, stone)
    }
  }
  recess(f)
  for (const x of [6.89, 9.77]) {
    shaft(f, x)
    box(x - 0.32, 3.62, -0.04, x + 0.32, 3.91, 0.81, light)
  }
  box(6.53, 3.88, 0, 10.44, 4.47, 0.73, stone)
  for (let i = 0; i < 15; i++) {
    const x = 6.66 + i * 0.25
    box(x - 0.064, 4.28, 0.72, x + 0.064, 4.5, 0.91, light)
  }
  box(6.51, 4.44, -0.01, 10.75, 4.7, 1.08, light)
  box(6.47, 4.67, -0.05, 10.79, 4.76, 1.13, shadow)
  box(7.03, 4.76, 0, 9.98, 4.91, 0.91, stone)
  figure(f, 8.13, 4.91, 0.36, 2.83)
  // The smaller figure rests against a fold that reaches across the robe.
  const fold = [8.18, 6.5, 0.97]
  const sleeve = [[7.81, 6.98, 0.52], [7.68, 6.18, 0.48], [8.19, 6.04, 0.42],
    [8.68, 6.24, 0.49], [8.55, 6.55, 0.69], [7.98, 6.65, 0.63]]
  for (let i = 0; i < sleeve.length; i++) {
    const a = sleeve[i], b = sleeve[(i + 1) % sleeve.length]
    f.face([fold, a, b], i % 2 ? stone : light)
    f.face([[8.21, 6.41, 0.25], a, b], shadow)
  }
  figure(f, 8.53, 6.12, 0.58, 1.14)
  for (const s of [-1, 1]) kneeling(f, 8.26 + s * 0.82, s)
}

function williamFront(f) {
  const { length: w, box } = f
  const l = w - 2.76, r = w - 1.64
  panel(f, 0, -0.5, l, 3.56, 0, side, brickFace)
  panel(f, r, -0.5, w, 3.56, 0, side, brickFace)
  panel(f, l, -0.5, r, 0, 0, stone)
  panel(f, 0, 3.56, w, 12.915, 0, side, brickFace)
  box(6.64, 12.914, -0.33, w, 14.34, 0.028, side)
  box(0, -0.18, 0, l, 0.56, 0.05, stone)
  box(r, -0.18, 0, w, 0.56, 0.05, stone)
  box(6.63, 4.09, 0, w, 4.4, 0.09, stone)
  for (const h of [5.23, 13.41, 14.25]) box(6.63, h, 0, w, h + 0.12, 0.09, stone)
  reveal(f, l, r, 0, 3.56, -0.52, stone)
  panel(f, l, 0, r, 3.56, -0.52, 0x6e3224)
  panel(f, l + 0.08, 2.68, r - 0.08, 3.46, -0.48, glass, 9.375)
  for (const u of [l, l + 0.56]) {
    panel(f, u + 0.065, 0.53, u + 0.49, 2.56, -0.47, dark)
    panel(f, u + 0.13, 0.61, u + 0.42, 2.49, -0.45, 0x5b3c34)
    box(u + 0.33, 1.02, -0.51, u + 0.39, 1.38, -0.35, stone)
  }
  for (const x of [l - 0.23, r]) box(x, 0, -0.03, x + 0.23, 3.61, 0.13, stone)
  box(l - 0.31, 3.56, 0, r + 0.31, 3.96, 0.14, stone)
  box(w - 3.42, 3.94, 0, w - 1.26, 4.07, 0.27, light)
  cross(f, w - 0.68, 2.82, 0, 1.08, 0xf4d997)
  box(w - 1.72, 7.26, 0, w - 1.08, 7.68, 0.41, stone)
  figure(f, w - 1.35, 7.63, 0.31, 3.06)
  figure(f, w - 1.78, 8.42, 0.44, 1.41)
  const x = w - 5.3
  litArch(f, x, 5.39, 9.04, 0.81, 0.03, 5)
  for (const u of [x - 0.9, x + 0.81]) box(u, 5.35, 0, u + 0.09, 9.04, 0.14, stone)
  box(x - 0.44, 1.47, 0, x + 0.44, 3.2, 0.05, shadow)
  panel(f, x - 0.35, 1.56, x + 0.35, 3.11, 0.066, glass, 9.375)
  for (const y of [2.11, 2.62]) panel(f, x - 0.35, y, x + 0.35, y + 0.05, 0.08, stone)
}

export function draw(batch, { ring, fit }) {
  const pine = rowFrame(batch, ring[0], ring[1], -0.68)
  const william = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  mass(batch, ring, pine, william, fit)
  pineFront(pine)
  williamFront(william)
}
