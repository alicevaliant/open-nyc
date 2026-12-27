import { project, rad } from './geo.js'
import { parkFixtures } from './park-fixtures.js'
import { Batch } from './tiles.js'
import mapped from './union-fixtures.json' with { type: 'json' }

const iron = 0x303a33,
  trim = 0x4b5349,
  stone = 0xa39e91
const bronze = 0x486555,
  patina = 0x7a8b72

function quad(m, points, color, light = 1) {
  m.quad(...points.map((p) => m.vertex(...p, color, light)))
}

// A frame along one railing or paving run. h is relative to the sloped grade.
function frame(m, [lon, lat, y], [endLon, endLat, Y]) {
  const { x, z } = project(lon, lat),
    end = project(endLon, endLat)
  const length = Math.hypot(end.x - x, end.z - z)
  const c = (end.x - x) / length,
    s = (end.z - z) / length
  const point = (u, h, v) => [x + c * u - s * v, y + ((Y - y) * u) / length + h, z + s * u + c * v]
  function box(a, b, lo, hi, w, color) {
    const ring = (h) => [point(a, h, -w), point(a, h, w), point(b, h, w), point(b, h, -w)]
    const high = ring(hi),
      low = ring(lo)
    quad(m, high, color, 1.11)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(m, [low[i], low[j], high[j], high[i]], color, [0.83, 1, 0.91, 0.76][i])
    }
  }
  return { length, point, box }
}

function railings(m) {
  for (const line of mapped.fences) {
    for (let i = 1; i < line.length; i++) {
      // In the park interior the mapped paths break through the lower park plane;
      // limit the grade shift so the continuous cap does not kink by a full step.
      const seat = ([lon, lat, y]) => [lon, lat, Math.min(y, -1.35)]
      const { length, point, box } = frame(m, seat(line[i - 1]), seat(line[i]))
      if (length < 0.06) continue
      box(0, length, -0.1, 0.13, 0.095, stone)
      box(0, length, 0.225, 0.266, 0.026, iron)
      box(0, length, 0.802, 0.847, 0.035, trim)
      const panels = Math.ceil(length / 2.65)
      const spacing = length / panels
      for (let j = 0; j < panels; j++) {
        const u = spacing * j
        box(u - 0.04, u + 0.04, 0.1, 0.94, 0.042, iron)
        box(u - 0.062, u + 0.062, 0.925, 0.979, 0.062, trim)
        const count = Math.floor(spacing / 0.28)
        for (let k = 1; k <= count; k++) {
          const a = u + (k * spacing) / (count + 1)
          box(a - 0.011, a + 0.011, 0.252, 0.891, 0.013, iron)
          // Wrought spear finials read in silhouette without making a solid panel.
          for (const v of [-0.014, 0.014]) {
            quad(
              m,
              [
                point(a, 0.88, v),
                point(a - 0.034, 0.943, v),
                point(a, 1.014, v),
                point(a + 0.034, 0.943, v),
              ],
              trim,
            )
          }
        }
      }
      if (i === line.length - 1) box(length - 0.04, length + 0.04, 0.1, 0.96, 0.045, trim)
    }
  }
}

function brickBands(m) {
  const tones = [0xb9987e, 0xac8068, 0xbc8d73, 0xc0987d, 0xa87f6c, 0xc7a18a]
  for (const line of mapped.paving) {
    for (let i = 1; i < line.length; i++) {
      // The vector tile's path ribbons are at -0.9 m. Keep the decorative insets
      // thinner than a curb and inside the underlying ribbon, with bare joints.
      const { length, point } = frame(m, [...line[i - 1], -0.881], [...line[i], -0.881])
      if (length < 0.52) continue
      for (let row = 0; row < 4; row++) {
        const l = (row - 2) * 0.193 + 0.008,
          r = l + 0.177
        for (let j = 0, u = 0.17 + (row % 2) * 0.14; u + 0.27 < length - 0.11; u += 0.29, j++) {
          quad(
            m,
            [point(u, 0, l), point(u, 0, r), point(u + 0.272, 0, r), point(u + 0.272, 0, l)],
            tones[(j * 17 + row * 7 + i * 13 + (j % 13)) % tones.length],
          )
        }
      }
    }
  }
}

// Independence Flagstaff: the actual mapped drum center, with simplified relief
// and sculpted profiles after NYC Parks' granite-and-bronze monument description.
function flagstaff(m) {
  const [lon, lat, y] = mapped.flag,
    { x, z } = project(lon, lat)
  const ringPoint = (a, h, r) => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
  function profile(rows, n = 24) {
    let low
    for (const [h, r, color] of rows) {
      const high = Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5) * Math.PI * 2) / n
        return m.vertex(...ringPoint(a, h, r), color, 0.93 - Math.cos(a + 0.8) * 0.19)
      })
      if (low)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(low[i], high[i], high[j], low[j])
        }
      low = high
    }
  }
  profile([
    [-0.12, 3.16, stone],
    [0.13, 3.16, stone],
    [0.13, 2.91, 0xb8ada0],
    [0.27, 2.91, stone],
    [0.27, 2.64, stone],
    [0.43, 2.64, 0xb0a899],
    [0.43, 2.34, stone],
    [0.54, 2.34, stone],
    [0.54, 2.11, 0xa7a599],
    [1.38, 2.11, 0xb1a79b],
    [1.42, 2.18, stone],
    [1.55, 2.18, 0xc1b9aa],
    [1.64, 2.06, 0xb9afa0],
    [1.64, 0.44, 0xb9afa0],
  ])
  for (const a of [0.1, Math.PI + 0.1]) {
    const blocks = [
      [-0.79, 0.79, 0.64, 1.32],
      [-0.74, 0.74, 0.69, 1.27],
    ]
    for (const [j, [l, r, lo, hi]] of blocks.entries()) {
      for (let k = 0; k < 12; k++) {
        const u = a + l + ((r - l) * k) / 12,
          v = a + l + ((r - l) * (k + 1)) / 12
        const d = 2.144 + 0.014 * j
        quad(
          m,
          [ringPoint(u, lo, d), ringPoint(v, lo, d), ringPoint(v, hi, d), ringPoint(u, hi, d)],
          j ? bronze : patina,
        )
        if (j && k % 3 !== 2) {
          const h = 0.91 + 0.04 * ((k * 7) % 6)
          quad(
            m,
            [
              ringPoint(u + 0.02, 0.76, d + 0.022),
              ringPoint(v - 0.014, 0.82, d + 0.02),
              ringPoint(v - 0.025, h, d + 0.03),
              ringPoint(u + 0.058, h + 0.025, d + 0.023),
            ],
            patina,
          )
        }
      }
    }
  }
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    quad(
      m,
      [
        ringPoint(a - 0.14, 0.82, 2.152),
        ringPoint(a + 0.14, 0.82, 2.152),
        ringPoint(a + 0.14, 1.24, 2.152),
        ringPoint(a - 0.14, 1.24, 2.152),
      ],
      bronze,
    )
    for (let j = 0; j < 5; j++) {
      const h = 0.9 + j * 0.055
      quad(
        m,
        [
          ringPoint(a - 0.1, h, 2.165),
          ringPoint(a + 0.1, h, 2.165),
          ringPoint(a + 0.1, h + 0.014, 2.165),
          ringPoint(a - 0.1, h + 0.014, 2.165),
        ],
        patina,
      )
    }
  }
  profile(
    [
      [1.63, 0.44, bronze],
      [1.8, 0.44, patina],
      [2.05, 0.2, bronze],
      [3.0, 0.16, bronze],
      [3.18, 0.115, 0xa7a8a0],
      [22.35, 0.067, 0xafb0a5],
      [22.38, 0.13, 0xb5a473],
      [22.52, 0.13, 0xb6a16f],
      [22.59, 0.02, 0xbba575],
    ],
    10,
  )
  const cloth = (u, v) => [
    x + 0.074 + 2.55 * u,
    y + 22.28 - v * 1.35 - u * 0.27,
    z + Math.sin(u * 10) * u * 0.31,
  ]
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 13; j++) {
      const u = i / 10,
        U = (i + 1) / 10,
        v = j / 13,
        V = (j + 1) / 13
      quad(
        m,
        [cloth(u, v), cloth(U, v), cloth(U, V), cloth(u, V)],
        i < 4 && j < 7 ? 0x3e5172 : j % 2 ? 0xeee7d6 : 0xaa4a49,
        1 - 0.15 * Math.sin(i),
      )
    }
}

export function unionPark() {
  const m = new Batch()
  brickBands(m)
  railings(m)
  for (const [lon, lat, bearing, width, y] of mapped.benches)
    parkFixtures(m, () => y, { benches: [[lon, lat, bearing, 'brown', width, true, true]], lamps: [] })
  for (const [lon, lat, y] of mapped.lamps)
    parkFixtures(m, () => y, { benches: [], lamps: [[lon, lat, 0, false]] })
  flagstaff(m)
  return m.pack()
}
