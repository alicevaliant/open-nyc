import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import earcut from 'earcut'

const brick = 0xc67f60, mortar = 0xd99f7f, dark = 0x8a503f, base = 0x505158
const iron = 0x252531, rim = 0x393942, pane = 0x485565, stone = 0xc3b5a4

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The plinth and red brick run between (not behind) the jambs.
function wall(f, l, r, y, h) {
  if (y < 0.72) {
    f.box(l, y, -0.32, r, 0.72, 0.034, base)
    y = 0.72
  }
  f.box(l, y, -0.31, r, h, 0, brick)
  for (let i = Math.ceil(y / 0.081); (i + 0.12) * 0.081 < h; i++) {
    const s = i * 0.081
    panel(f, l, r, s, s + 0.009, 0.006, mortar)
  }
}

function glazing(f, l, r, y, h, across, transom, depth) {
  const z = -depth
  const rail = (a, b, lo, hi) => f.box(a, lo, z - 0.012, b, hi, z + 0.061, iron)
  for (let i = 0; i < across; i++) {
    const a = l + (r - l) * i / across, b = l + (r - l) * (i + 1) / across
    panel(f, a, b, y, h, z, pane, 9.25 + 0.125 * (i % 2))
    if (i) rail(a - 0.032, a + 0.032, y, h)
  }
  rail(l, l + 0.055, y, h)
  rail(r - 0.055, r, y, h)
  for (const s of [y, transom, h - 0.062]) rail(l + 0.055, r - 0.055, s, s + 0.062)
}

function upper(f) {
  const { box, length: w } = f
  let cursor = 0
  for (const x of [0.825, 2.29, 3.64, 5.88, 8.17, 10.2, 11.7, 13.43]) {
    const l = x - 0.422, r = x + 0.422
    wall(f, cursor, l, 4.16, 7.96)
    wall(f, l, r, 4.16, 5.08)
    const head = x < 1 ? 6.88 : 6.78
    wall(f, l, r, head, 7.96)
    glazing(f, l, r, 5.08, head, 1, 5.91, 0.105)
    box(l - 0.05, 5.016, -0.19, r + 0.05, 5.095, 0.078, stone)
    for (let i = -6; i <= 6; i++) {
      const a = x + i * 0.072
      panel(f, a - 0.033, a + 0.033, head + 0.01, head + 0.242, 0.012, i % 3 ? brick : 0xc07b5c)
    }
    cursor = r
  }
  wall(f, cursor, w, 4.16, 7.96)
  for (const [l, r, n] of [[1.55, 4.55, 10], [5.15, 9.07, 14], [9.69, 12.55, 10]]) {
    for (const x of [l, r]) box(x - 0.045, 5.012, 0, x + 0.045, 7.766, 0.074, 0xb57458)
    box(l, 7.727, 0, r, 7.776, 0.075, dark)
    for (let i = 0; i < n; i++) {
      const x = l + (i + 0.5) * (r - l) / n
      box(x - 0.036, 7.466, 0, x + 0.036, 7.73, 0.067, dark)
      box(x - 0.055, 7.52, 0.048, x + 0.055, 7.594, 0.095, brick)
    }
  }
  wall(f, 0, w, 7.96, 8.88)
  for (const y of [7.99, 8.06, 8.67, 8.74]) box(0, y, 0, w, y + 0.03, 0.057, dark)
  box(0, 8.864, -0.25, w, 9.52, 0.073, iron)
  for (const [y, z] of [[8.87, 0.14], [8.98, 0.17], [9.22, 0.22], [9.36, 0.28], [9.49, 0.32]]) {
    box(0, y, 0.059, w, y + 0.065, z, rim)
  }
  for (let x = 0.04; x < w - 0.09; x += 0.102) box(x, 9.077, 0.069, x + 0.059, 9.201, 0.134, 0x868088)
}

function canopy({ box }, l, r, y, depth, n) {
  const h = y + (n === 3 ? 0.243 : 0.165)
  box(l, y + 0.031, 0, r, h, depth, iron)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = l + i * (r - l) / n, z = j * depth / n
      box(a + 0.044, y, z + 0.026, a + (r - l) / n - 0.044, y + 0.034,
        z + depth / n - 0.026, n === 3 ? 0xc8cacc : 0x84848b)
    }
  }
}

function doors(f) {
  const { box, length: w } = f
  let cursor = 0
  for (const [l, r, h] of [[0.39, 1.45, 2.14], [1.81, 4.13, 3.01], [5.99, 7.19, 2.99],
    [8.05, 12.46, 3.64], [13.07, 14.19, 2.45]]) {
    wall(f, cursor, l, -0.55, 4.16)
    wall(f, l, r, h, 4.16)
    cursor = r
    if (l < 1 || l > 13) {
      box(l, -0.47, -0.33, r, h, -0.299, l < 1 ? iron : stone)
      if (l < 1) box(0.81, 0.79, -0.3, 0.92, 1.63, -0.286, 0xb29868)
      else {
        for (let i = 0; i < 2; i++) box(l - 0.045, -0.5, -0.287, w, (i + 1) * 0.162, 0.61 - i * 0.315, stone)
      }
    } else if (l < 2) {
      glazing(f, l, r, 0, h, 2, 2.55, 0.19)
      for (const x of [2.88, 3.06]) box(x - 0.019, 0.523, -0.145, x + 0.019, 1.65, -0.096, stone)
      box(l, -0.55, -0.31, r, 0.015, 0.022, base)
    } else {
      wall(f, l, r, -0.55, 0.76)
      glazing(f, l, r, 0.76, h, l > 8 ? 4 : 1, 2.66, 0.17)
      box(l - 0.02, 0.72, -0.17, r + 0.02, 0.779, 0.08, base)
    }
  }
  wall(f, cursor, w, -0.55, 4.16)
  box(5.08, 1.01, 0, 5.953, 2.26, 0.137, iron)
  panel(f, 5.14, 5.893, 1.067, 2.21, 0.142, 0x454354)
  for (const x of [1.59, 4.34]) box(x - 0.051, 1.12, 0, x + 0.051, 1.41, 0.056, iron)
  canopy(f, 0.42, 1.51, 2.485, 1.177, 1)
  canopy(f, 1.288, 8.029, 3.451, 2.522, 3)
  canopy(f, 13, 14.26, 2.553, 1.282, 1)
  for (const [x, color, accent] of [[1.578, 0x231c3b, 0xb55968], [4.83, 0x544268, 0xa14862],
    [9.36, 0xcdc3d7, 0xac506e], [12.84, 0x35376c, 0xc85274]]) {
    for (const y of [5.341, 7.56]) box(x - 0.019, y, 0, x + 0.019, y + 0.036, 0.54, stone)
    box(x - 0.009, 5.37, 0.03, x + 0.009, 7.563, 0.513, color)
    box(x - 0.014, 7.16, 0.03, x + 0.014, 7.274, 0.513, accent)
  }
}

function plate(f, plan, y, h, slope) {
  const edge = plan.map(([x, d]) => [x, h - slope * d, -d])
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(t => edge[t]), 0x827971, 5)
  }
  for (let i = 0; i < plan.length; i++) {
    const a = edge[i], b = edge[(i + 1) % plan.length]
    if (a[2] === 0 && b[2] === 0) continue
    f.face([a, b, [b[0], y, b[2]], [a[0], y, a[2]]], 0x996351)
  }
}

// Set the photo's vertical scale by the high laser returns on the parapet.
function elevation(f) {
  const scale = 10.66 / 9.555
  return {
    length: f.length,
    face: (points, color, kind) => f.face(points.map(([x, y, z]) => [x, y * scale, z]), color, kind),
    box: (l, y, z, r, h, d, color) => f.box(l, y * scale, z, r, h * scale, d, color),
  }
}

export function draw(m, { ring }) {
  const [a, b] = ring, f = rowFrame(m, a, b, -0.68)
  const scale = (TILE / 4096) ** 2 / f.length
  const dx = (b[0] - a[0]) * scale, dz = (b[1] - a[1]) * scale
  const plan = ring.map(([x, z]) => [
    (x - a[0]) * dx + (z - a[1]) * dz, (x - a[0]) * dz - (z - a[1]) * dx,
  ])
  const step = ([x, d], start) => [start + (x - start) * 12.43 / d, 12.43]
  const left = step(plan[5], 0), right = step(plan[2], f.length)
  plate(f, [[0, 0], [f.length, 0], right, left], -0.6, 9.313, 0.0462)
  plate(f, [left, right, ...plan.slice(2)], -0.6, 18.3186, 0.0488)
  f.box(0.99, 8.62, -10.75, 1.78, 10.325, -0.67, 0x887970, 5)
  f.box(0.81, 16.71, -30.31, 3.98, 21.52, -24.51, 0x997663)
  f.box(0.764, 21.51, -30.36, 4.03, 21.61, -24.46, 0x746963, 5)
  const facade = elevation(f)
  upper(facade)
  doors(facade)
}
