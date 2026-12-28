import earcut from 'earcut'
import { Batch } from './tiles.js'
import { openFences } from './fences.js'
import { rad } from './geo.js'

// Local metres from the cottage's NW corner; +v runs down Grand Concourse.
// OpenStreetMap in harbor/14-4828-6150: park 3050862972, grass 3050863032–92,
// footways 56990000, monument 2763025632 and playground 100958421211.
// Checked against NYC OTI 2024 orthos 18/98414–15/77263. Trees, furniture,
// playground fittings, ramp alignment and elevations are illustrative.
const c = Math.cos(32 * rad),
  s = Math.sin(32 * rad),
  tau = 2 * Math.PI
const polar = (x, z, r, a, h) => [x + Math.cos(a) * r, z + Math.sin(a) * r, h]
const iron = 0x293839,
  white = 0xfff9e7,
  ash = 0xc6c0b4,
  stone = 0xe7decc,
  cream = 0xffe4a6,
  walk = 0xbcb6ab,
  night = 0x213037
export function poe() {
  const m = new Batch()
  function vertex([u, v, h], color, light = 1, kind = 0) {
    return m.vertex(9247.42 + c * u - s * v, h - 0.83, -16894.46 + s * u + c * v, color, light, kind)
  }
  function face(points, color, light, kind) {
    const ids = points.map((p) => vertex(p, color, light, kind))
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function pave(points, h, color, kind = -0.75) {
    const ids = points.map(([u, v]) => vertex([u, v, h], color, 1, kind))
    for (const i of earcut(points.flat())) m.indices.push(ids[i])
  }
  function box(x, X, z, Z, lo, hi, color, kind) {
    const rect = (h) => [
        [x, z, h],
        [X, z, h],
        [X, Z, h],
        [x, Z, h],
      ],
      a = rect(lo),
      b = rect(hi)
    face(b, color, 1.03, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, [0.75, 0.9, 1, 0.8][i], kind)
    }
  }
  const post = (u, v, r, lo, hi, color) => box(u - r, u + r, v - r, v + r, lo, hi, color)
  function beam(a, b, r, color) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      dh = b[2] - a[2],
      d = Math.hypot(dx, dz),
      len = Math.hypot(d, dh),
      angle = Math.atan2(dz, dx),
      x = Math.cos(angle),
      z = Math.sin(angle)
    const ring = ([u, v, h]) =>
      [0, 1, 2].map((i) => {
        const w = r * Math.cos((tau * i) / 3),
          y = (r * Math.sin((tau * i) / 3)) / len
        return [u - z * w - x * dh * y, v + x * w - z * dh * y, h + d * y]
      })
    const A = ring(a),
      B = ring(b)
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      face([A[i], B[i], B[j], A[j]], color, 0.78 + 0.13 * i)
    }
  }
  function turn(u, v, n, rows) {
    let prev
    for (const [r, h, color, kind] of rows) {
      const ring = Array.from({ length: n }, (_, i) =>
        vertex(
          polar(u, v, r, (tau * i) / n, h),
          color,
          0.93 - 0.17 * Math.cos((tau * i) / n + 0.5),
          kind,
        ),
      )
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], ring[i], ring[j], prev[j])
        }
      prev = ring
    }
  }
  const disk = (u, v, r, h, color, n = 16) =>
    face(
      Array.from({ length: n }, (_, i) => polar(u, v, r, (tau * i) / n, h)),
      color,
    )
  const fences = []
  function fence(points, h, bars = false) {
    const start = m.indices.length
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [X, Z] = points[j],
        n = Math.ceil(Math.hypot(X - x, Z - z) / (bars ? 0.18 : 2.2))
      for (const y of [0.19, h - 0.12]) beam([x, z, y], [X, Z, y], 0.04, iron)
      for (let i = 0; i < n; i++) {
        const u = x + ((X - x) * i) / n,
          v = z + ((Z - z) * i) / n
        if (!bars || i % 10 === 0) post(u, v, 0.045, 0.01, h + 0.045, iron)
        else
          face(
            [
              [u, v, 0.08],
              [u + ((0.03 * (X - x)) / n) * 6, v + ((0.03 * (Z - z)) / n) * 6, 0.08],
              [u + ((0.03 * (X - x)) / n) * 6, v + ((0.03 * (Z - z)) / n) * 6, h],
              [u, v, h],
            ],
            iron,
          )
      }
    }
    fences.push([start, m.indices.length])
  }
  function grounds() {
    const perimeter = [
      [-3, 162],
      [-5.7, 32],
      [-8.4, -20],
      [-6, -23],
      [-2, -25.4],
      [3, -25.9],
      [8, -24],
      [12, -21],
      [17, -14],
      [29, 6],
      [39.7, 29],
      [61.8, 113.5],
      [62.9, 150],
      [61.7, 157],
      [59, 159.5],
      [10, 174],
      [3, 172],
      [0.5, 170],
    ]
    pave(perimeter, 0, walk, -10)
    perimeter.forEach((a, i) => {
      const b = perimeter[(i + 1) % perimeter.length]
      face(
        [
          [...a, -1.1],
          [...b, -1.1],
          [...b, 0],
          [...a, 0],
        ],
        ash,
      )
    })
    const lawns = [
      [
        [11.9, 9.6],
        [17.6, 5],
        [18.9, 0.4],
        [18.1, -6],
        [21, -7.5],
        [29, 6],
        [39.7, 29],
        [31.5, 29.9],
        [24, 23.7],
      ],
      [
        [-5.7, 30],
        ...perimeter.slice(2, 8),
        [19, -11],
        [16, -6],
        [11, 0],
        [0, 0],
        [0, 7.3],
        [7.5, 7.3],
        [7.3, 10],
        [6, 15],
        [2.5, 26],
        [-1, 30],
      ],
      [
        [48.5, 117],
        [53, 112],
        [54, 109],
        [53.6, 106],
        [40, 45],
        [38, 42],
        [33, 34],
        [40.7, 33],
        [60.5, 109],
        [61.8, 114],
        [62.6, 151],
        [60, 151],
        [50, 137],
        [50, 129],
      ],
      [
        [17, 87],
        [18, 88.3],
        [36.6, 87.6],
        [37, 86],
        [33.4, 73.1],
        [43, 70.3],
        [50, 106],
        [49.7, 110.4],
        [46.5, 113],
        [36.5, 106.3],
        [33, 105.8],
        [24.4, 106.5],
        [14, 111],
        [12, 110.5],
        [9, 106],
        [8.8, 101],
        [9.7, 89],
        [12.8, 81],
        [11.7, 78.6],
        [14.4, 77],
        [16.6, 78.7],
      ],
      [
        [10, 70],
        [8.5, 43],
        [9.4, 39],
        [11, 36],
        [13, 34.5],
        [25.4, 34],
        [33, 39],
        [35.6, 43],
        [41.8, 68],
        [33, 70],
        [30, 66.5],
        [28, 65],
        [23, 65],
        [20, 66],
        [19, 68],
        [16.6, 74.5],
        [15, 75],
        [12, 73],
      ],
      [
        [2, 171],
        [-3, 162],
        [-5.7, 35],
        [-2, 35],
        [0.7, 37],
        [5, 44],
        [6.4, 48],
        [7, 72],
        [9, 79],
        [7, 87],
        [5.6, 101],
        [6, 105],
        [8.2, 116],
        [3.5, 127],
        [1, 138],
        [4, 148],
        [10, 157],
      ],
      [
        [3, 30],
        [7, 22],
        [9.8, 13],
        [11, 14],
        [26, 30],
      ],
      [
        [13, 159],
        [26, 160],
        [38, 154],
        [47, 141],
        [56, 155],
        [14, 169],
        [9, 168],
      ],
    ]
    lawns.forEach((points, i) => {
      pave(points, 0.04, i % 2 ? 0x92ad5a : 0x94b561, 8)
      points.forEach((p, j) => {
        const q = points[(j + 1) % points.length]
        face(
          [
            [...p, 0],
            [...q, 0],
            [...q, 0.04],
            [...p, 0.04],
          ],
          ash,
        )
      })
    })
    fence(
      [
        [-5.7, 30],
        [-8.3, -20],
        [-3, -25],
        [6, -25],
        [12, -21],
        [28, 5],
        [39, 29],
        [8, 30],
      ],
      1.46,
      true,
    )
    fence(
      [
        [-5.7, 30],
        [1, 30],
      ],
      1.46,
      true,
    )
    fence(
      [
        [11, 36],
        [9, 42],
        [10.5, 69],
        [13, 73],
        [16, 74],
      ],
      0.66,
    )
    fence(
      [
        [12, 109],
        [15, 110],
        [24, 106],
        [34, 105],
        [45, 112],
      ],
      0.66,
    )
    fence(
      [
        [35, 38],
        [39, 44],
        [53, 108],
        [49, 114],
      ],
      0.66,
    )
    fence(
      [
        [-5.5, 35],
        [-3, 161],
      ],
      1.05,
    )
  }

  // Exterior references: historichousetrust.org/houses/edgar-allan-poe-cottage/
  // and urbanomnibus.net/2012/07/field-trip-poe-park-and-cottage/.
  function cottage() {
    const timber = 0xf3f0e5,
      cedar = 0x715848,
      shutter = 0x2c4940,
      glass = 0x4a6666
    const panels = (x, X, v, y, Y, color) =>
      face(
        [
          [x, v, y],
          [X, v, y],
          [X, v, Y],
          [x, v, Y],
        ],
        color,
      )
    box(0, 9.5, 0, 5.4, 0.02, 4.22, timber)
    box(9.5, 14.4, 0, 5.35, 0.02, 2.5, timber)
    box(14.4, 16.6, 0.1, 3.5, 0.02, 2, timber)
    // Internal tops block passage below the overhead roof cut in walkSurface.
    box(0.01, 14.39, 0.01, 5.34, 0.08, 1.96, ash)
    for (const x of [0, 9.5])
      face(
        [
          [x, 0, 4.22],
          [x, 5.4, 4.22],
          [x, 2.7, 6.22],
        ],
        timber,
      )
    for (const z of [0, 5.35])
      face(
        [
          [9.5, z, 2.48],
          [14.4, z, 2.48],
          [9.5, z, 4.08],
        ],
        timber,
      )
    for (let i = 1; i < 22; i++) {
      const y = 0.195 * i
      panels(0, 9.5, 5.405, y, y + 0.018, ash)
      panels(0, 9.5, -0.01, y, y + 0.018, ash)
      if (y < 4) panels(9.5, Math.min(14.4, 9.5 + (4 - y) * 3), 5.36, y, y + 0.018, ash)
      face(
        [
          [-0.01, 0, y],
          [-0.01, 5.4, y],
          [-0.01, 5.4, y + 0.018],
          [-0.01, 0, y + 0.018],
        ],
        ash,
      )
    }
    function roof(a, b, d, e) {
      const below = (p) => [p[0], p[1], p[2] - 0.12]
      face([a, b, d, e], cedar)
      face([below(a), below(b), below(d), below(e)], ash)
      for (const [p, q] of [
        [a, b],
        [b, d],
        [d, e],
        [e, a],
      ])
        face([p, q, below(q), below(p)], white)
      const along = (p, q, t) => p.map((f, i) => f + t * (q[i] - f) + (i === 2 ? 0.01 : 0))
      for (let i = 0; i < 18; i++) {
        const t = i / 18
        face([along(a, e, t), along(b, d, t), along(b, d, t + 0.013), along(a, e, t + 0.013)], 0x46352b)
      }
    }
    for (const v of [-0.17, 5.57])
      roof([-0.15, 2.7, 6.34], [9.65, 2.7, 6.34], [9.65, v, 4.23], [-0.15, v, 4.23])
    roof([9.49, -0.15, 4.21], [9.49, 5.57, 4.21], [14.58, 5.57, 2.56], [14.58, -0.15, 2.56])
    roof([-0.18, 5.34, 3.65], [9.72, 5.34, 3.65], [9.72, 7.67, 3.25], [-0.18, 7.67, 3.25])
    for (const [x, y] of [
      [8.73, 6.95],
      [12.66, 4.9],
    ]) {
      post(x, 2.7, 0.34, y - 1.92, y, 0x904e36)
      for (let j = 1; j < 13; j++) post(x, 2.7, 0.345, y - 0.11 * j, y - 0.11 * j + 0.012, 0xccab91)
      post(x, 2.7, 0.39, y, y + 0.1, ash)
      post(x, 2.7, 0.18, y + 0.1, y + 0.22, night)
    }
    function sash(x, v, y, wide, tall, shutters = true) {
      const d = Math.sign(v || -1),
        left = x - wide / 2,
        right = x + wide / 2
      panels(left - 0.065, right + 0.065, v + d * 0.025, y - 0.07, y + tall + 0.07, white)
      panels(left, right, v + d * 0.04, y, y + tall, glass)
      for (let j = 1; j < 3; j++)
        panels(
          left + (j * wide) / 3 - 0.014,
          left + (j * wide) / 3 + 0.014,
          v + d * 0.06,
          y,
          y + tall,
          white,
        )
      if (shutters) {
        for (let j = 1; j < 4; j++)
          panels(
            left,
            right,
            v + d * 0.06,
            y + (tall * j) / 4 - 0.018,
            y + (tall * j) / 4 + 0.018,
            white,
          )
        for (const a of [left - 0.47, right + 0.09]) {
          panels(a, a + 0.38, v + d * 0.045, y - 0.04, y + tall + 0.04, shutter)
          for (const h of [y + 0.1, y + tall - 0.12])
            panels(a, a + 0.38, v + d * 0.065, h, h + 0.06, night)
        }
      }
    }
    for (const x of [3.65, 5.78]) {
      sash(x, 5.4, 1.42, 0.81, 1.24)
      sash(x, 0, 1.42, 0.81, 1.24)
    }
    sash(10.77, 5.35, 1.24, 0.82, 1.26)
    for (const x of [2.9, 7]) sash(x, 5.4, 3.79, 1, 0.28, false)
    // Paired upper windows above the lean-to, with white muntins.
    for (const v of [1.56, 3.83]) {
      box(9.49, 9.54, v - 0.3, v + 0.3, 4.11, 4.81, white)
      for (const d of [-0.12, 0.12])
        for (const y of [4.17, 4.48]) box(9.54, 9.56, v + d - 0.102, v + d + 0.102, y, y + 0.27, glass)
    }
    for (const x of [1.68, 8.51]) {
      panels(x - 0.58, x + 0.58, 5.44, 0.9, 3.11, white)
      panels(x - 0.47, x + 0.47, 5.46, 0.91, 3.02, x < 2 ? 0xccc6b5 : night)
      if (x > 2) box(x + 0.46, x + 0.52, 5.45, 6.31, 0.91, 3.02, timber)
      post(x - 0.36, 5.5, 0.045, 1.85, 1.92, 0xc18d40)
    }
    box(0, 9.5, 5.39, 7.38, 0.02, 0.8, 0x4b5344)
    for (let j = 0; j < 55; j++)
      for (const d of [-0.44, 0.44]) {
        const x = 0.3 + j * 0.16
        beam([x, 7.4, 0.09], [x + d, 7.4, 0.79], 0.023, 0x879480)
      }
    box(-0.03, 9.55, 5.39, 7.48, 0.79, 0.95, timber)
    face(
      [
        [-0.03, 5.39, 0.96],
        [9.55, 5.39, 0.96],
        [9.55, 7.48, 0.96],
        [-0.03, 7.48, 0.96],
      ],
      0x968672,
    )
    for (let i = 1; i < 14; i++) {
      const z = 5.4 + i * 0.146
      face(
        [
          [0, z, 0.965],
          [9.5, z, 0.965],
          [9.5, z + 0.009, 0.965],
          [0, z + 0.009, 0.965],
        ],
        cedar,
      )
    }
    for (const x of [0.11, 2.27, 5, 7.62, 9.36]) post(x, 7.29, 0.089, 0.93, 3.22, white)
    box(-0.03, 9.5, 7.18, 7.42, 3.03, 3.23, white)
    for (let i = 0; i < 51; i++) post(0.17 + i * 0.147, 7.28, 0.027, 0.96, 1.84, timber)
    box(0.05, 7.65, 7.22, 7.35, 1.8, 1.9, white)
    for (let i = 0; i < 5; i++) {
      const v = 7.48 + i * 0.34,
        y = 0.8 - i * 0.154
      box(7.6, 9.4, v, v + 0.34, 0.01, y, white)
      box(7.6, 9.4, v, v + 0.36, y, y + 0.016, 0x887969)
    }
    for (const x of [7.61, 9.37]) {
      beam([x, 7.31, 1.88], [x, 9.14, 1.04], 0.078, white)
      for (let j = 1; j <= 10; j++)
        post(x, 7.32 + 0.18 * j, 0.035, 0.94 - 0.082 * j, 1.88 - 0.082 * j, timber)
    }
  }

  // 1925 rotunda: www.untappedcities.com/in-search-of-poe/.
  // NYC Parks (highlights/19892) records the new encircling access ramp.
  function bandstand() {
    const u = 23.6,
      v = 135.2,
      patina = 0x76ad9b,
      copper = 0x47776d
    const p = (r, a, h) => polar(u, v, r, a, h),
      north = -tau / 4
    disk(u, v, 21, 0.055, 0xb6aea3, 72)
    for (const r of [8.1, 13, 17.5, 20.6])
      for (let i = 0; i < 80; i++) {
        const a = (tau * i) / 80,
          b = a + tau / 80 - 0.002
        face(
          [p(r, a, 0.064), p(r + 0.28, a, 0.064), p(r + 0.28, b, 0.064), p(r, b, 0.064)],
          i % 2 ? 0xe2d2bb : 0xd4c4ac,
        )
      }
    turn(u, v, 50, [
      [4.47, 0.04, ash],
      [4.47, 1.31, stone],
      [4.59, 1.32, white],
      [4.59, 1.5, white],
    ])
    disk(u, v, 4.59, 1.5, ash, 50)
    for (let j = 0; j < 9; j++) {
      const z = v - 4.3 - j * 0.34
      box(u - 1.04, u + 1.04, z - 0.34, z, 0.04, 1.35 - j * 0.145, stone)
    }
    for (const x of [u - 1, u + 1]) {
      beam([x, v - 7.37, 1.1], [x, v - 4.3, 2.42], 0.053, iron)
      for (let j = 0; j < 4; j++) post(x, v - 4.3 - j, 0.04, 1.32 - j * 0.43, 2.42 - j * 0.43, iron)
    }
    for (let i = 0; i < 10; i++) {
      const a = north + (tau * (i + 0.5)) / 10,
        b = a + tau / 10,
        [x, z] = p(4.04, a, 0)
      turn(x, z, 8, [
        [0.4, 1.5, stone],
        [0.4, 1.68, white],
        [0.32, 1.71, ash],
        [0.32, 1.79, white],
        [0.26, 1.85, white],
        [0.223, 5.25, stone],
        [0.29, 5.29, ash],
        [0.29, 5.39, white],
        [0.36, 5.42, stone],
        [0.36, 5.52, white],
      ])
      disk(x, z, 0.225, 2.1, white, 8) // solid shaft below the overhead walk cutoff
      if (i !== 9 && i !== 0) {
        for (const h of [1.61, 2.41, 2.55]) beam(p(4.07, a, h), p(4.07, b, h), 0.034, iron)
        for (let j = 1; j < 13; j++) {
          const bar = (h) => {
            const q = p(4.07, a, h),
              r = p(4.07, b, h)
            return q.map((f, k) => f + ((r[k] - f) * j) / 13)
          }
          beam(bar(1.61), bar(2.54), 0.023, iron)
        }
      }
    }
    // Ramp descends clockwise, landing to the west of the stairs. Top
    // opening fits between two columns and the adjacent run of railings.
    const n = 42,
      start = north + 0.61
    face([p(4.47, start, 0.04), p(6.1, start, 0.04), p(6.1, start, 1.5), p(4.47, start, 1.5)], stone)
    for (const h of [1.87, 2.43]) beam(p(4.53, start, h), p(6.04, start, h), 0.04, iron)
    beam(p(4.53, start, 1.5), p(4.53, start, 2.43), 0.04, iron)
    for (let i = 0; i < n; i++) {
      const a = start + (i * 5.15) / n,
        b = start + ((i + 1) * 5.15) / n
      const height = (t) => 1.5 - (1.43 * Math.max(0, t - 3)) / (n - 3),
        y = height(i),
        Y = height(i + 1)
      face([p(4.53, a, y), p(6.1, a, y), p(6.1, b, Y), p(4.53, b, Y)], ash)
      face([p(6.1, a, 0.045), p(6.1, b, 0.045), p(6.1, b, Y), p(6.1, a, y)], stone)
      for (const r of [4.66, 6.04]) {
        if (r < 5 && i < 3) continue
        for (const h of [0.37, 0.93]) beam(p(r, a, y + h), p(r, b, Y + h), 0.038, iron)
        if (i % 2 === 0) beam(p(r, a, y), p(r, a, y + 0.94), 0.046, iron)
      }
    }
    turn(u, v, 50, [
      [4.43, 5.5, white],
      [4.43, 5.61, white],
      [4.36, 5.64, ash],
      [4.36, 6, stone],
      [4.52, 6.08, white],
      [4.64, 6.24, white],
      [4.64, 6.31, white],
      [4.32, 6.36, ash],
      [4.32, 6.68, copper],
      [0.71, 7.38, patina],
      [0.67, 7.46, copper],
      [0.32, 7.52, patina],
    ])
    turn(u, v, 10, [
      [0.33, 7.51, patina],
      [0.15, 7.65, copper],
      [0.19, 7.8, patina],
      [0.01, 8, copper],
    ])
    disk(u, v, 0.012, 8, copper, 8)
    disk(u, v, 4.43, 5.5, 0xcec5b3, 50)
    for (let i = 0; i < 50; i++) {
      const a = (tau * i) / 50
      beam(p(4.32, a, 6.69), p(0.68, a, 7.4), 0.023, copper)
      if (i % 5 === 0) {
        const [x, z] = p(3.5, a, 0)
        post(x, z, 0.081, 5.42, 5.52, cream)
      }
    }
  }

  // Toshiko Mori's contrasting slate wings, cantilevered roof and tall
  // cottage-facing gallery window: tmarch.com/poe.
  function gallery() {
    const slate = 0x435160,
      frame = 0x633d32
    const north = [
      [-0.3, 49.2, 6.85],
      [6.7, 49.2, 6.85],
      [7.3, 72.3, 3.8],
      [-4.3, 74.2, 3.55],
      [-2.1, 54.7, 6.12],
      [-0.9, 55, 6.09],
    ]
    const south = [
      [-4.3, 74.2, 3.55],
      [7.3, 72.3, 3.8],
      [10.1, 81.2, 4.86],
      [0.3, 84.2, 5.03],
      [-0.1, 82.8, 4.89],
      [-1.4, 83.1, 4.94],
    ]
    function wing(points) {
      const footprint = points.map(([x, z]) => [x, z])
      pave(footprint, 2, night, 0)
      const indices = earcut(footprint.flat()),
        ids = points.map((p) => vertex(p, slate))
      for (const i of indices) m.indices.push(ids[i])
      points.forEach(([x, z, h], i) => {
        const [X, Z, H] = points[(i + 1) % points.length]
        face(
          [
            [x, z, 0],
            [x, z, h],
            [X, Z, H],
            [X, Z, 0],
          ],
          slate,
          0.81 + 0.16 * Math.sin(i),
        )
        beam([x, z, h], [X, Z, H], 0.095, 0x70818b)
        const len = Math.hypot(X - x, Z - z)
        for (let j = 1; j < Math.min(h, H) * 3; j++) {
          const y = j / 3
          face(
            [
              [x + (0.01 * (Z - z)) / len, z - (0.01 * (X - x)) / len, y],
              [X + (0.01 * (Z - z)) / len, Z - (0.01 * (X - x)) / len, y],
              [X + (0.01 * (Z - z)) / len, Z - (0.01 * (X - x)) / len, y + 0.018],
              [x + (0.01 * (Z - z)) / len, z - (0.01 * (X - x)) / len, y + 0.018],
            ],
            night,
          )
        }
      })
    }
    wing(north)
    wing(south)
    const top = [
      [-1, 46.8, 7.2],
      [7.4, 46.8, 7.2],
      [7.62, 55.1, 6.24],
      [-1.56, 55.1, 6.24],
    ]
    const base = top.map(([x, z, y]) => [x, z, y - 0.34])
    face(top, 0x546372)
    face(base, night)
    top.forEach((p, i) => {
      const j = (i + 1) % 4
      face([p, top[j], base[j], base[i]], slate)
    })
    box(0.56, 5.86, 49.01, 49.21, 0.76, 6.02, frame)
    for (let i = 0; i < 3; i++) {
      const x = 0.68 + i * 1.7
      box(x, x + 1.65, 48.99, 49.02, 0.9, 5.88, [0x496367, 0x5a7372, 0x648382][i])
    }
    function glazing(z, Z, lo, hi, count) {
      const x = (v) => 6.71 + 0.026 * (v - 49.2)
      face(
        [
          [x(z), z, lo],
          [x(Z), Z, lo],
          [x(Z), Z, hi],
          [x(z), z, hi],
        ],
        0x749399,
      )
      for (let i = 0; i <= count; i++) {
        const v = z + ((Z - z) * i) / count
        post(x(v), v, 0.048, lo, hi, night)
      }
      for (const y of [lo, hi]) beam([x(z), z, y], [x(Z), Z, y], 0.086, frame)
    }
    glazing(50.5, 57, 0.89, 2.84, 4)
    glazing(66, 70.6, 0.07, 3.06, 4)
    for (let i = 0; i < 2; i++) {
      const v = 68.18 + i * 0.37
      post(7.28, v, 0.04, 0.74, 1.32, ash)
    }
  }
  function play() {
    const mat = 0x555563,
      gold = 0xf7b948,
      blue = 0x4384a1,
      red = 0xb8543b
    pave(
      [
        [17.25, 86.7],
        [17, 75],
        [20, 68.5],
        [24, 66],
        [29, 66.5],
        [32.5, 70],
        [36.5, 87],
      ],
      0.066,
      mat,
    )
    fence(
      [
        [17, 86.8],
        [16.8, 79],
      ],
      1.11,
      true,
    )
    fence(
      [
        [17, 75],
        [20, 68],
        [24, 65.8],
        [29, 66],
        [32.6, 70],
        [36.7, 87],
        [20, 87.2],
      ],
      1.11,
      true,
    )
    for (const [x, z] of [
      [23, 72],
      [29, 72],
      [23, 78],
    ]) {
      disk(x, z, 2.92, 0.071, 0x6c8495)
      box(x - 1, x + 1, z - 1, z + 1, 1.12, 1.32, red)
      for (let i = 0; i < 4; i++) {
        const a = (tau * (i + 0.5)) / 4,
          b = a + tau / 4,
          [u, v] = polar(x, z, 1.3, a, 0)
        post(u, v, 0.071, 0.07, 3.15, gold)
        face([polar(x, z, 1.8, a, 3.1), polar(x, z, 1.8, b, 3.1), [x, z, 3.94]], i % 2 ? blue : 0x34617a)
      }
    }
    for (let i = 0; i < 15; i++) {
      const a = 1 + i * 0.27,
        y = 1.31 - 0.27 * Math.sin((Math.PI * i) / 14)
      box(23 + a, 23 + a + 0.24, 71.48, 72.52, y - 0.09, y, gold)
      box(22.48, 23.52, 72 + a, 72 + a + 0.24, y - 0.09, y, blue)
    }
    for (const d of [-0.58, 0.58]) {
      beam([24, 72 + d, 2.07], [28, 72 + d, 2.07], 0.052, iron)
      beam([23 + d, 73, 2.07], [23 + d, 77, 2.07], 0.052, iron)
      beam([23 + d, 79, 1.55], [23 + d, 82, 0.34], 0.12, gold)
      beam([29 + d, 72.9, 1.79], [29 + d, 74.1, 0.08], 0.065, gold)
    }
    for (let i = 0; i < 5; i++)
      beam([28.4, 74 - 0.2 * i, 0.28 + 0.24 * i], [29.6, 74 - 0.2 * i, 0.28 + 0.24 * i], 0.061, blue)
    face(
      [
        [22.47, 79, 1.3],
        [23.53, 79, 1.3],
        [23.53, 82, 0.15],
        [22.47, 82, 0.15],
      ],
      0xc7d1d5,
    )
    for (const x of [27, 33])
      for (const d of [-1, 1]) beam([x, 83 + 1.44 * d, 0.07], [x, 83, 2.88], 0.086, blue)
    beam([26.8, 83, 2.88], [33.2, 83, 2.88], 0.09, blue)
    for (const x of [28, 30, 32]) {
      for (const d of [-1, 1]) beam([x + d * 0.37, 83, 2.88], [x + d * 0.29, 83, 0.57], 0.021, ash)
      box(x - 0.32, x + 0.32, 82.85, 83.15, 0.52, 0.59, gold)
    }
  }

  function garden() {
    const leaf = [0x568447, 0x76983f, 0x98ad4d, 0x497849, 0x6f9249]
    function clump(x, z, y, r, color, n) {
      const top = vertex([x, z, y + r], color, 1.14),
        bottom = vertex([x, z, y - r * 0.9], color, 0.62)
      // Stagger the rings so each lobe reads round rather than conical in profile.
      const ring = (side) =>
        Array.from({ length: n }, (_, i) => {
          const a = x + (tau * (i + side * 0.25)) / n
          return vertex(
            polar(x, z, r * 0.9, a, y + r * (0.44 * side + 0.12 * Math.cos(4 * a + x))),
            color,
            0.91 + 0.13 * side + 0.17 * Math.sin(a - 1.5),
          )
        })
      const lo = ring(-1),
        hi = ring(1)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        m.indices.push(bottom, lo[i], lo[j], hi[j], hi[i], top)
        m.quad(lo[i], lo[j], hi[j], hi[i])
      }
    }
    const trees = [
      [-4, -10],
      [8, -14],
      [-5, 4],
      [-3, 18],
      [24, 6],
      [29, 19],
      [17, 27],
      [-1, 47],
      [12, 42],
      [19, 41],
      [31, 44],
      [24, 55],
      [14, 60],
      [32, 61],
      [39, 52],
      [43, 66],
      [37, 77],
      [43, 91],
      [48, 104],
      [34, 97],
      [19, 96],
      [13, 88],
      [1, 97],
      [0, 112],
      [2, 122],
      [55, 118],
      [57, 132],
      [52, 146],
      [43, 154],
      [33, 159],
      [21, 165],
      [5, 161],
      [1, 148],
    ]
    trees.forEach(([x, z], i) => {
      const h = 10 + 3 * Math.cos(i * 1.37),
        r = h * 0.28,
        bark = 0x705442
      disk(x, z, 1.14, 0.052, 0x766344, 9)
      turn(x, z, 6, [
        [0.43, 0.045, bark],
        [0.25, 1.2, bark],
        [0.19, 4.15, bark],
        [0.09, h * 0.79, bark],
      ])
      for (let k = 0; k < 4; k++) {
        const a = i + (k * tau) / 4,
          [u, v, y] = polar(x, z, r * 0.86, a, h * (0.72 + 0.09 * Math.sin(i + k)))
        beam([x, z, 3.3], [u, v, y], 0.17, bark)
        clump(u, v, y, r, leaf[(i + k) % 5], 5)
      }
      clump(x, z, h, r * 1.2, leaf[(i + 1) % 5], 5)
    })
    for (const [x, z, X, Z] of [
      [0.4, 8, 6.9, 8],
      [10.4, 7, 13.7, 7],
      [5.8, 10, 2, 24],
      [13.4, 13.2, 23, 26],
      [11, 37, 10, 47],
    ]) {
      for (let i = 0; i < 23; i++) {
        const u = x + ((X - x) * i) / 23 + 0.32 * Math.sin(i * 2),
          v = z + ((Z - z) * i) / 23 + 0.39 * Math.cos(7 * i),
          r = 0.48 + 0.23 * Math.sin(17 * i)
        clump(u, v, r * 0.73, r, i % 4 ? leaf[i % 5] : 0x843d51, 4)
        if (i % 3) clump(u, v, 1.65 * r, 0.107, i % 2 ? white : 0xffb348, 3)
      }
    }
    post(2, 14, 0.059, 0.03, 8.1, ash)
    post(2, 14, 0.095, 8.08, 8.21, 0xe8c073)
    for (let i = 0; i < 13; i++) {
      const h = 7.9 - 0.09 * i
      const stripe = i % 2 ? white : 0xbc4941
      face(
        [
          [2, 14, h],
          [3.02, 14.19, h - 0.15],
          [3.02, 14.19, h - 0.24],
          [2, 14, h - 0.09],
        ],
        stripe,
      )
      face(
        [
          [3.02, 14.19, h - 0.15],
          [4.1, 14.02, h - 0.06],
          [4.1, 14.02, h - 0.15],
          [3.02, 14.19, h - 0.24],
        ],
        stripe,
      )
    }
    face(
      [
        [2, 13.98, 7.9],
        [2.97, 14.15, 7.75],
        [2.97, 14.15, 7.13],
        [2, 13.98, 7.28],
      ],
      0x2c4678,
    )
  }
  function furniture() {
    for (const [x, z] of [
      [2, 29],
      [26, 29],
      [10, 44],
      [36, 50],
      [10.9, 72],
      [42.5, 75],
      [9, 94],
      [46, 110],
      [6, 119],
      [46, 136],
      [26, 159],
      [2, 147],
    ]) {
      turn(x, z, 6, [
        [0.23, 0, iron],
        [0.23, 0.21, iron],
        [0.11, 0.55, iron],
        [0.062, 3.77, iron],
        [0.16, 3.81, iron],
        [0.14, 4, iron],
      ])
      turn(x, z, 6, [
        [0.12, 3.96, cream, 9],
        [0.26, 4.39, cream, 9],
        [0.22, 4.53, cream, 9],
      ])
      turn(x, z, 6, [
        [0.28, 4.49, iron],
        [0.15, 4.62, iron],
        [0.01, 4.76, iron],
      ])
    }
    for (const [x, z] of [
      [27, 108],
      [19.2, 157.2],
    ]) {
      turn(x, z, 8, [
        [0.2, 0, iron],
        [0.16, 0.67, iron],
        [0.32, 0.91, iron],
        [0.33, 0.99, ash],
        [0.02, 0.9, ash],
      ])
      post(x + 0.18, z, 0.05, 0.95, 1.12, ash)
    }
    for (let i = 0; i < 20; i++) {
      const a = (tau * (i + 0.5)) / 20,
        [x, z] = polar(23.6, 135.2, 19.6, a, 0)
      const p = (u, v, y) => [
        x + Math.cos(a) * v - Math.sin(a) * u,
        z + Math.sin(a) * v + Math.cos(a) * u,
        y,
      ]
      for (const u of [-0.94, 0.94]) {
        beam(p(u, -0.17, 0.05), p(u, -0.17, 0.5), 0.06, iron)
        beam(p(u, 0.15, 0.05), p(u, 0.34, 0.96), 0.06, iron)
        beam(p(u, -0.19, 0.45), p(u, 0.22, 0.45), 0.053, iron)
      }
      for (let j = 0; j < 3; j++) {
        const v = -0.19 + j * 0.177,
          y = 0.57 + j * 0.145
        beam(p(-1.23, v, 0.46), p(1.23, v, 0.46), 0.113, 0x446455)
        beam(p(-1.23, 0.2 + 0.048 * j, y), p(1.23, 0.2 + 0.048 * j, y), 0.09, 0x39584d)
      }
    }
    // A brass-on-blue marker beside the gate, not a reproduction of its text.
    post(11, 30, 0.073, 0.04, 1.87, iron)
    box(10, 12, 29.96, 30.09, 1.19, 2.09, 0xd1ab5f)
    box(10.04, 11.96, 29.93, 30.12, 1.23, 2.05, 0x1d3551)
    for (let i = 0; i < 5; i++)
      box(10.33, 11.67, 30.12, 30.132, 1.32 + 0.078 * i, 1.34 + 0.078 * i, 0xb99755)
    const letters = ['111101111100100', '111101101101111', '111100110100111']
    letters.forEach((glyph, j) => {
      for (let i = 0; i < 15; i++)
        if (glyph[i] === '1') {
          const x = 10.6 + j * 0.29 + (i % 3) * 0.063,
            h = 1.99 - 0.055 * Math.floor(i / 3)
          face(
            [
              [x, 30.14, h],
              [x + 0.063, 30.14, h],
              [x + 0.063, 30.14, h - 0.055],
              [x, 30.14, h - 0.055],
            ],
            cream,
          )
        }
    })
  }

  grounds()
  cottage()
  bandstand()
  gallery()
  play()
  garden()
  furniture()
  return openFences(m.pack(), fences)
}
