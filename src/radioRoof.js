import { TILE } from './geo.js'
import { Batch } from './tiles.js'

// 87 Third Ave, harbor 14/4825/6161, feature 2481652922. Local X runs back
// from Third, Z along the frontage. Keep the slight jogs of the L: the
// base tile, not the city 57 ft measurement, puts this particular roof at 18.
const scale = TILE / 4096
const c = 33 / Math.hypot(33, 17),
  s = 17 / Math.hypot(33, 17)
const outline = [
  [0, 0],
  [38.259, 0.146],
  [38.186, 10.876],
  [21.788, 10.668],
  [22.068, 17.142],
  [0, 16.801],
]

export function radioRoof() {
  const m = new Batch()
  const tar = 0x484750,
    zinc = 0x97a6a5,
    edge = 0xe3dcc8,
    iron = 0x403839,
    red = 0xad5940
  function face(points, color, light = 1) {
    m.quad(
      ...points.map(([x, y, z]) =>
        m.vertex(4142 * scale + c * x - s * z, 18 + y, 7450 * scale + s * x + c * z, color, light),
      ),
    )
  }
  function slab(x, z, y, w, d, col) {
    const l = x - w / 2,
      r = x + w / 2,
      a = z - d / 2,
      b = z + d / 2
    face(
      [
        [l, y, a],
        [r, y, a],
        [r, y, b],
        [l, y, b],
      ],
      col,
    )
  }
  function box(x, z, y, w, d, h, col, cap = col) {
    const top = y + h
    for (const sign of [-1, 1]) {
      const l = x - w / 2,
        r = x + w / 2,
        a = z - d / 2,
        b = z + d / 2,
        p = x + (sign * w) / 2,
        q = z + (sign * d) / 2
      face(
        [
          [l, y, q],
          [r, y, q],
          [r, top, q],
          [l, top, q],
        ],
        col,
        sign === 1 ? 0.91 : 0.65,
      )
      face(
        [
          [p, y, a],
          [p, y, b],
          [p, top, b],
          [p, top, a],
        ],
        col,
        sign === 1 ? 0.72 : 0.82,
      )
    }
    slab(x, z, top, w, d, cap)
  }
  // Crossed strips give narrow tubes a silhouette in both street and plan views.
  function tube([x, y, z], [u, v, w], r, color) {
    const dx = u - x,
      dy = v - y,
      dz = w - z,
      length = Math.hypot(dx, dy, dz)
    const a = Math.atan2(dz, dx),
      p = Math.cos(a) * r,
      q = Math.sin(a) * r
    function strip(i, j, k) {
      face(
        [
          [x - i, y - j, z - k],
          [x + i, y + j, z + k],
          [u + i, v + j, w + k],
          [u - i, v - j, w - k],
        ],
        color,
      )
    }
    strip(-q, 0, p)
    strip((-p * dy) / length, (r * Math.hypot(dx, dz)) / length, (-q * dy) / length)
  }
  // NYC 2024 orthos: pale broad front, long two-tone rear run, dark
  // rectangular lights and scattered plant. Profiles and finishes imagined.
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [u, v] = outline[(i + 1) % outline.length]
    const len = Math.hypot(u - x, v - z),
      a = (u - x) / len,
      b = (v - z) / len
    // Miter both skins and the flashing, reversing at the one inside corner.
    const start = i === 3 ? -1 : 1,
      end = i === 2 ? -1 : 1
    function band(d, y, f, h, color, l, r) {
      const point = (t, k, j) => [x + a * t - b * k, j, z + b * t + a * k]
      face(
        [
          point(l ?? start * d, d, y),
          point(r ?? len - end * d, d, y),
          point(r ?? len - end * f, f, h),
          point(l ?? start * f, f, h),
        ],
        color,
      )
    }
    band(0, 0, 0, 0.56, 0x9f5d49)
    band(0.26, 0, 0.26, 0.56, tar)
    band(0.26, 0.23, 0.54, 0.065, 0x8e8981)
    band(-0.05, 0.56, -0.05, 0.67, 0xb5aa91)
    band(0.31, 0.56, 0.31, 0.67, 0xa79a85)
    band(-0.05, 0.67, 0.31, 0.67, edge)
    for (let t = 1.16; t < len - 0.4; t += 1.16) band(-0.05, 0.682, 0.31, 0.682, 0x8b8178, t, t + 0.024)
  }
  // Roll roofing in two fields; alternating laps and a handful of repairs.
  for (let i = 0; i < 38; i++) {
    const l = Math.max(0.27, i),
      r = i === 21 ? 21.76 : Math.min(i + 1, 37.94),
      b = i < 22 ? 16.61 : 10.52
    slab(
      (l + r) / 2,
      (b + 0.36) / 2,
      0.036,
      r - l,
      b - 0.36,
      [0xddd8c9, 0xe1dcce, 0xe4e0d4, 0xdedacc][i % 4],
    )
    slab(l + 0.02, (b + 0.36) / 2, 0.052, 0.04, b - 0.36, 0xbcb8ac)
  }
  slab(21.88, 5.44, 0.036, 0.24, 10.16, 0xdedacc)
  for (const [x, z] of [
    [2, 11],
    [7, 8],
    [8, 8],
    [18, 3],
    [29, 8],
    [16, 15],
  ])
    slab(x, z, 0.06, 0.88, 1.3, 0xcac7ba)
  box(23.7, 3, 0.05, 27.4, 5.28, 0.21, tar, 0xbab4a5)
  for (let i = 11; i <= 37; i++) slab(i, 3, 0.28, 0.052, 5.27, 0x948d86)
  box(23.7, 5.6, 0.26, 27.44, 0.14, 0.1, zinc, edge)

  function light(x, z, w, d) {
    slab(x, z, 0.08, w + 0.4, d + 0.4, 0xa4a295)
    box(x, z, 0.075, w + 0.21, d + 0.21, 0.28, tar, zinc)
    const l = x - w / 2,
      r = x + w / 2,
      n = Math.ceil(w / 0.72)
    for (const side of [-1, 1]) {
      const a = z + (side * d) / 2
      face(
        [
          [l, 0.36, a],
          [r, 0.36, a],
          [r, 0.81, z],
          [l, 0.81, z],
        ],
        side < 0 ? 0x3f5963 : 0x679096,
      )
      face(
        [
          [l, 0.4, a],
          [r, 0.4, a],
          [r, 0.49, a - side * d * 0.1],
          [l, 0.49, a - side * d * 0.1],
        ],
        side < 0 ? 0x718e94 : 0xa4c1be,
      )
      for (let i = 0; i <= n; i++) {
        const u = l + (i * w) / n
        tube([u, 0.37, a], [u, 0.82, z], 0.045, iron)
      }
    }
    for (const u of [l, r])
      face(
        [
          [u, 0.36, z - d / 2],
          [u, 0.36, z + d / 2],
          [u, 0.81, z + 0.04],
          [u, 0.81, z - 0.04],
        ],
        tar,
      )
    box(x, z, 0.8, w + 0.12, 0.12, 0.085, zinc, edge)
  }
  light(6.48, 1.68, 3.6, 1.76)
  light(15.95, 13.65, 2.67, 1.88)
  light(35.78, 6.28, 1.49, 2.24)
  // Louvered curb and small sheet-metal elbows along the cross seam.
  slab(2.16, 5.59, 0.063, 3.28, 3.32, 0x888579)
  box(2.07, 5.53, 0.06, 3.02, 3, 0.24, tar)
  box(2.07, 5.53, 0.3, 2.72, 2.75, 1.47, red)
  box(2.07, 5.53, 1.77, 2.95, 2.97, 0.17, edge, 0x908c81)
  for (let i = -2; i <= 2; i++) slab(2.07 + i * 0.54, 5.53, 1.958, 0.046, 2.97, 0xbdb6a6)
  for (let i = 0; i < 5; i++) box(2.07, 6.95, 0.71 + 0.16 * i, 1.93, 0.15, 0.12, tar, zinc)
  for (const z of [9.6, 13.42]) {
    slab(10.27, z, 0.072, 1.74, 1.58, 0x9d968a)
    box(10.13, z, 0.06, 1.06, 1.42, 0.2, tar)
    box(10.13, z, 0.26, 0.75, 1.1, 0.81, zinc)
    box(10.36, z, 1.07, 1.22, 1.2, 0.37, zinc, edge)
    box(10.99, z, 1.06, 0.07, 1.24, 0.4, tar)
  }
  for (const x of [12.45, 20.18, 27.65, 31.7]) {
    slab(x, 5.03, 0.29, 1.19, 1.15, 0xa19c91)
    slab(x, 5.96, 0.078, 1.19, 0.72, 0x9c998d)
    box(x, 5.56, 0.06, 0.93, 1.33, 0.4, iron)
    box(x, 5.56, 0.46, 0.71, 1.09, 0.32, zinc)
    box(x, 5.56, 0.78, 0.87, 1.2, 0.13, edge)
  }
  function condenser(x, z) {
    slab(x, 5.31, 0.284, 1.77, 0.54, 0x898981)
    slab(x, 6.25, 0.073, 1.77, 1.33, 0xa9a499)
    box(x, z, 0.085, 1.5, 1.5, 0.26, tar)
    box(x, z, 0.345, 1.38, 1.38, 0.88, zinc, edge)
    for (let i = 0; i < 7; i++) box(x, z + 0.7, 0.48 + 0.091 * i, 1.15, 0.05, 0.05, iron)
    const p = (i, r, y) => [x + r * Math.cos((i * Math.PI) / 8), y, z + r * Math.sin((i * Math.PI) / 8)]
    for (let i = 0; i < 16; i++) {
      face([p(i, 0.06, 1.26), p(i, 0.57, 1.26), p(i + 1, 0.57, 1.26), p(i + 1, 0.06, 1.26)], iron)
      if (i % 4 === 0)
        face([p(i, 0.06, 1.28), p(i + 1, 0.49, 1.28), p(i + 2, 0.49, 1.28), p(i + 1, 0.06, 1.28)], zinc)
    }
    for (let i = -4; i <= 4; i++)
      slab(x, z + i * 0.12, 1.31, 2 * Math.sqrt(0.56 ** 2 - (i * 0.12) ** 2), 0.026, 0xa7a393)
  }
  condenser(16.42, 5.96)
  condenser(18.29, 5.96)
  for (let x = 12; x <= 32; x += 5) box(x, 8.57, 0.048, 0.45, 0.72, 0.19, tar)
  for (const z of [8.46, 8.68]) {
    slab(21.75, z, 0.081, 21.5, 0.18, 0xb2ab9b)
    tube([11, 0.29, z], [32.5, 0.29, z], 0.075, zinc)
    tube([11, 0.29, z], [10.54, 0.54, 9.14], 0.075, zinc)
  }
  box(32.5, 8.57, 0.07, 0.23, 0.44, 0.37, tar)
  tube([32.5, 0.29, 8.57], [32.5, 0.29, 5.72], 0.075, zinc)
  box(32.47, 5.72, 0.07, 0.23, 0.23, 0.37, tar)
  // Small sheet-metal stacks with flared rain caps.
  for (const [x, z] of [
    [7.6, 15.97],
    [18.37, 16.17],
    [9.45, 2.08],
    [33.28, 2.22],
  ]) {
    const base = x > 10 && z < 4 ? 0.26 : 0.035
    box(x, z, base, 0.75, 0.75, 0.08, tar)
    box(x, z, base + 0.08, 0.58, 0.58, 0.1, zinc)
    const point = (i, r, y) => [
      x + Math.cos((i * Math.PI) / 5) * r,
      y + base,
      z + Math.sin((i * Math.PI) / 5) * r,
    ]
    for (let i = 0; i < 10; i++) {
      function sleeve(r, y, R, Y, col) {
        face(
          [point(i, r, y), point(i + 1, r, y), point(i + 1, R, Y), point(i, R, Y)],
          col,
          0.82 + 0.18 * Math.sin((i * Math.PI) / 5),
        )
      }
      sleeve(0.27, 0.18, 0.17, 0.38, zinc)
      sleeve(0.17, 0.38, 0.17, 1.06, zinc)
      sleeve(0.16, 1.06, 0.16, 1.24, tar)
      sleeve(0.32, 1.24, 0.038, 1.37, edge)
    }
  }
  // NYC Resistor, “We’ve got ham!” (2010-06-15): 60-foot dipole.
  // A period vignette, not a claim the rig remains. Show both sagging legs,
  // ceramic insulators, center feed and an offset loop of coax.
  const center = 13.75,
    span = 9.1,
    z = 7.43
  for (const side of [-1, 0, 1]) {
    const x = center + side * (span + 0.33),
      top = side ? 3.57 : 4.13
    slab(x, z, 0.064, 0.95, 0.92, 0xadac9e)
    box(x, z, 0.062, 0.64, 0.62, 0.23, tar)
    box(x, z, 0.292, 0.37, 0.39, 0.15, red, edge)
    box(x, z, 0.44, 0.133, 0.133, top - 0.44, 0x758588)
    for (const h of [0.51, 1.68, 2.42]) box(x, z, h, 0.18, 0.18, 0.093, iron)
    for (const d of [-1, 1]) {
      tube([x, 1.72, z], [x + d * 0.43, 0.18, z + d * 0.89], 0.026, iron)
      box(x + d * 0.43, z + d * 0.89, 0.065, 0.37, 0.26, 0.16, tar)
    }
    box(x, z, top - 0.3, 0.154, 0.154, 0.25, red)
    box(x, z, top - 0.05, 0.16, 0.16, 0.13, edge)
    if (side === 0) continue
    const end = center + side * span
    tube([end, 3.41, z], [x, 3.41, z], 0.085, iron)
    for (const t of [0.055, 0.16, 0.265]) box(end + side * t, z, 3.31, 0.068, 0.2, 0.2, edge)
    let last = [center, 3.97, z]
    for (let i = 1; i <= 8; i++) {
      const t = i / 8,
        next = [center + side * span * t, 3.97 - 0.56 * t - 1.32 * t * (1 - t), z]
      tube(last, next, 0.038, iron)
      last = next
    }
  }
  box(center, z, 3.73, 0.39, 0.43, 0.33, 0xc56932, edge)
  const cable = [
    [0, 3.8],
    [0.17, 2.65],
    [0.13, 1.5],
    [0.24, 0.43],
    [0.73, 0.18],
    [1.51, 0.28],
    [1.7, 0.64],
    [1.47, 0.92],
    [1.11, 0.7],
    [1.22, 0.36],
    [2, 0.12],
    [3.1, 0.12],
  ]
  for (let i = 1; i < cable.length; i++) {
    const point = ([u, y]) => [center + u, y, z + 0.19]
    tube(point(cable[i - 1]), point(cable[i]), 0.042, iron)
  }
  box(center + 3.1, z + 0.19, 0.065, 0.33, 0.3, 0.22, iron, zinc)
  return m.pack()
}
