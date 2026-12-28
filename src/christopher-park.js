import earcut from 'earcut'
import { geographic } from './geo.js'
import { parkFixtures } from './park-fixtures.js'
import { storefront } from './shop-kit.js'

// [east, south + 2180] in viewer metres. Three separate beds leave the
// mapped gates open. See surveys/christopher-park.json for sources and fit.
const north = [
  [112.38, 0.79],
  [108.95, -4.1],
  [108.62, -5.07],
  [108.9, -5.84],
  [109.87, -6.36],
  [129.36, -10.1],
]
const south = [
  [134.73, 1.15],
  [119.72, 8.14],
  [118.5, 8.36],
  [117.8, 8.2],
  [117.21, 7.69],
  [114.16, 3.34],
]
const east = [
  [131.72, -10.55],
  [142.6, -12.28],
  [168.36, -17.69],
  [169.9, -17.65],
  [170.58, -17.1],
  [170.64, -16.35],
  [169.65, -15.17],
  [136.77, 0.2],
]
const hollow = [
  [132.23, -8.91],
  [133.43, -9.13],
  [134.85, -9.07],
  [136.08, -8.88],
  [137.41, -7.88],
  [138.36, -6.22],
  [138.59, -5.36],
  [138.51, -4.25],
  [137.76, -2.91],
  [135.93, -1.67],
]
const iron = 0x222a30,
  granite = 0xb4aa9f,
  grade = -0.665
const pride = [0xd92e4a, 0xff832e, 0xf9da42, 0x24a260, 0x2262bb, 0x803f9e]

function span(m, [x, z], [X, Z]) {
  const w = Math.hypot(X - x, Z - z)
  return { ...storefront(m, (x + X) / 2, (z + Z) / 2 - 2180, (z - Z) / w, (X - x) / w), w }
}

function railing({ panel, face, w }, outer) {
  const top = outer ? 1.41 : 0.88
  panel(0, 0.01, 0.072, w, 0.13, granite, 0.144)
  for (const h of [0.25, top - 0.095, top]) panel(0, h, 0.027, w, 0.034, iron, 0.054)
  // Crossed strips keep the rail readable from along the pavement as well as head on.
  const count = Math.ceil(w / 0.157)
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5),
      r = i % 13 === 0 ? 0.03 : 0.013
    panel(x, 0.14, 0, r * 2, top - 0.08, iron)
    face(
      [
        [x, 0.14, -r],
        [x, 0.14, r],
        [x, top + 0.06, r],
        [x, top + 0.06, -r],
      ],
      iron,
    )
    if (outer)
      face(
        [
          [x, top + 0.05, 0],
          [x + 0.044, top + 0.13, 0],
          [x, top + 0.24, 0],
          [x - 0.044, top + 0.13, 0],
        ],
        iron,
      )
  }
}

function gate(m, a, b, arch = false) {
  const { panel, w, stroke } = span(m, a, b)
  for (const s of [-1, 1]) {
    const x = (s * w) / 2
    panel(x, 0, 0.16, 0.35, 0.16, granite, 0.32)
    panel(x, 0.16, 0.09, 0.14, 1.93, iron, 0.18)
    for (const h of [0.26, 1.64, 1.94]) panel(x, h, 0.124, 0.25, 0.06, iron, 0.248)
    panel(x, 2.08, 0.04, 0.065, 0.17, iron, 0.08)
    // Gates folded back against the inner rails, without a sill across the entrance.
    for (let i = 0; i < 7; i++) panel(x, 0.21, i * 0.115, 0.028, 1.43, iron, 0.027)
    for (const h of [0.3, 1.57]) panel(x, h, 0.78, 0.058, 0.045, iron, 0.78)
  }
  if (!arch) return
  const height = (x) => 2.01 + 0.76 * (1 - ((2 * x) / w) ** 2)
  for (let i = 0; i < 16; i++) {
    const x = w * (i / 16 - 0.5),
      X = x + w / 16
    for (const h of [0, 0.146]) stroke(x, height(x) + h, X, height(X) + h, 0, 0.043, iron)
    stroke(x, height(x), X, height(X) + 0.146, 0, 0.024, iron)
  }
  // Climbing foliage on the northern pier and over part of the arch (NPS fig. 39).
  for (let i = 0; i < 14; i++) {
    const t = Math.min(1, 0.52 + i * 0.058)
    const x = a[0] + (b[0] - a[0]) * t,
      z = a[1] + (b[1] - a[1]) * t
    const y = height(w * (t - 0.5)) + 0.125 - Math.max(i - 8, 0) * 0.252
    loft(
      m,
      [
        [x, z, y - 0.213, 0.105],
        [x, z, y, 0.26],
        [x, z, y + 0.173, 0.144],
      ],
      i % 2 ? 0x437141 : 0x648845,
      5,
    )
  }
  const sign = span(m, north[1], north[0])
  sign.panel(0, 0.58, 0.092, 1.43, 0.79, 0x493837, 0.16)
  sign.word('STONEWALL', 0, 1.075, 0.099, 1.22, 0.16, 0xfff5df)
  sign.word('NATIONAL', 0, 0.894, 0.099, 1.04, 0.109, 0xfff5df)
  sign.word('MONUMENT', 0, 0.717, 0.099, 1.12, 0.109, 0xfff5df)
}

// Faceted horizontal sections: east, south, height, radii.
function loft(m, rows, color, n = 7) {
  let prev
  for (const [x, z, h, w, d = w] of rows) {
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n
      return m.vertex(
        x + w * Math.cos(a),
        grade + h,
        z - 2180 + d * Math.sin(a),
        color,
        0.88 + 0.22 * Math.sin(a - 0.8),
      )
    })
    if (prev)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        m.quad(prev[i], prev[j], ring[j], ring[i])
      }
    prev = ring
  }
  for (let i = 2; i < n; i++) m.indices.push(prev[0], prev[i - 1], prev[i])
}

function paving(m, ring, h, color, kind = 0) {
  const cap = ring.map(([x, z]) => m.vertex(x, grade + h, z - 2180, color, 1, kind))
  for (const i of earcut(ring.flat())) m.indices.push(cap[i])
}

function bed(m, outside, inside) {
  const ring = [...outside, ...inside]
  paving(m, ring, 0.115, 0x586637, -9)
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    railing(span(m, a, b), outside === east || i < outside.length - 1)
    // A broken edge of flowering shrubs; leave the surveyed tree inventory intact.
    const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.05)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t
      const u = x - ((b[1] - a[1]) * 0.53) / n,
        v = z + ((b[0] - a[0]) * 0.53) / n
      const h = 0.52 + 0.18 * Math.sin(u * 4.23 + v)
      loft(
        m,
        [
          [u, v, 0.12, 0.35],
          [u, v, h - 0.085, 0.57],
          [u, v, h + 0.17, 0.16],
        ],
        [0x68864b, 0x427050, 0x4a703d, 0x819951][(i + j) % 4],
        5,
      )
      if (j % 4 === 1)
        for (let k = -1; k < 2; k++) {
          const p = u + 0.15 * k,
            q = v + 0.073 * k * k
          loft(
            m,
            [
              [p, q, h + 0.077, 0.07],
              [p, q, h + 0.21, 0.115],
              [p, q, h + 0.275, 0.064],
            ],
            k ? 0xdb7a8b : 0xffc9a4,
            5,
          )
        }
    }
  }
}

function seats(m) {
  const benches = []
  // Backed benches face into the path. Keep an uninterrupted seat under the seated pair.
  for (const [x, z, a, w] of [
    [117.92, -4.25, -15, 2.12],
    [121.64, -4.93, -12, 4.87],
    [126.87, -6.05, -12, 5.5],
    [119.95, 3.24, 210, 3.4],
    [125.37, 2.8, 155, 4.92],
    [130.56, 0.38, 155, 6.3],
  ]) {
    const { lon, lat } = geographic(x, z - 2180)
    benches.push([lon, lat, a, '#374342', w, true, true])
  }
  const lamps = [
    [115, -3.9],
    [125.9, -8.48],
    [118.4, 4.04],
    [133.27, 0.08],
  ].map(([x, z]) => {
    const { lon, lat } = geographic(x, z - 2180)
    return [lon, lat, 0]
  })
  parkFixtures(m, () => grade, { benches, lamps })
}

// Original simplified volumes, not casts or scans. Two pairs, one at rest
// on the north bench and one standing just inside the open court.
function figures(m) {
  const chalk = 0xf7f5ec
  // Lean heads and turn knees and shoes towards each other. Keep the four
  // silhouettes abstract; no facial detail or surface likeness.
  function body(x, z, y, c, turn, seated = false) {
    const cast = (rows) =>
      loft(
        m,
        rows.map(([u, v, h, r, d]) => [x + u, z + v, y + h, r, d ?? r]),
        c,
      )
    const hip = seated ? 0.45 : 0.86
    for (const s of [-1, 1]) {
      const u = s * 0.108
      const foot = u + (seated ? turn * 0.042 : s * 0.059) + turn * 0.058
      const reach = (seated ? 0.54 : 0.06) + s * turn * 0.081
      cast([
        [foot, reach + 0.056, 0, 0.088, 0.146],
        [foot, reach + 0.06, 0.064, 0.085, 0.145],
        [foot, reach, 0.115, 0.065, 0.076],
      ])
      const knee = seated ? 0.39 : 0.032
      cast([
        [foot, reach, 0.065, 0.068],
        [foot, reach, 0.19, 0.086],
        [u + turn * 0.065, knee, 0.445, 0.097, 0.104],
        [u + turn * 0.052, seated ? 0.22 : 0.038, hip + 0.053, 0.101, seated ? 0.277 : 0.125],
        [u, 0, hip + 0.135, 0.099, 0.127],
      ])
    }
    const lean = turn * (seated ? 0.078 : 0.051),
      h = hip + (turn < 0 ? 0.56 : 0.602)
    cast([
      [0, 0, hip, 0.215, 0.153],
      [0, 0, hip + 0.14, 0.229, 0.15],
      [lean * 0.38, 0, hip + 0.271, 0.178, 0.141],
      [lean, 0, h - 0.102, 0.232, 0.145],
      [lean, 0, h - 0.047, 0.234, 0.122],
      [lean, 0, h + 0.025, 0.092, 0.086],
      [lean, 0.014, h + 0.119, 0.067],
    ])
    cast([
      [lean + turn * 0.031, 0.065, h + 0.065, 0.071, 0.077],
      [lean + turn * 0.036, 0.04, h + 0.164, 0.105, 0.129],
      [lean, 0.018, h + 0.263, 0.117, 0.122],
      [lean, 0.015, h + 0.325, 0.086, 0.095],
      [lean, 0, h + 0.35, 0.033, 0.048],
    ])
    for (const s of [-1, 1]) {
      if (!seated && s === turn && turn > 0 && c === chalk) continue
      const lap = seated || turn < 0
      const hand = seated && s === turn ? turn * 0.325 : lap ? s * 0.173 : s * 0.264
      cast([
        [hand, lap ? 0.246 : 0.034, hip + (lap ? 0.112 : -0.106), 0.044, 0.069],
        [hand, lap ? 0.239 : 0.041, hip + (lap ? 0.184 : 0.028), 0.063, 0.074],
        [s * 0.274 + lean * 0.48, 0.029, hip + 0.243, 0.072, 0.079],
        [s * 0.203 + lean, 0, h - 0.075, 0.085, 0.106],
      ])
    }
  }
  body(126.52, -5.98, 0, chalk, 1, true)
  body(127.18, -6.115, 0, chalk, -1, true)
  body(125.19, -4.03, 0, chalk, 1)
  body(125.96, -4.26, 0, chalk, -1)
  loft(
    m,
    [
      [125.613, -4.13, 1.326, 0.243, 0.107],
      [125.617, -4.134, 1.417, 0.337, 0.105],
      [125.623, -4.135, 1.467, 0.194, 0.076],
    ],
    chalk,
  )
  // A taller bronze on a pale granite plinth, facing west into the park.
  const bronze = 0x43625d
  const { panel, word, stroke } = storefront(m, 144.36, -2189.16, -0.95, 0.31225)
  for (const [w, y, h] of [
    [1.96, 0.115, 0.18],
    [1.68, 0.295, 0.13],
    [1.38, 0.425, 1.23],
    [1.51, 1.655, 0.14],
  ])
    panel(0, y, w / 2, w, h, granite, w)
  panel(0, 0.425, -0.69, 1.38, 1.23, granite)
  stroke(0.23, 2.79, 0.43, 1.8, 0.1, 0.044, bronze)
  word('SHERIDAN', 0, 1.32, 0.701, 1.1, 0.13, 0x615e56)
  body(144.36, -9.16, 1.78, bronze, -1)
  loft(
    m,
    [
      [144.36, -9.16, 2.28, 0.29, 0.372],
      [144.36, -9.16, 3.11, 0.201, 0.286],
    ],
    bronze,
  )
  loft(
    m,
    [
      [144.32, -9.16, 3.49, 0.19, 0.16],
      [144.36, -9.16, 3.627, 0.137],
    ],
    bronze,
  )
}

function ellsworth(m) {
  const x = 174.2,
    z = -18.42
  loft(
    m,
    [
      [x, z, 0, 0.58],
      [x, z, 0.11, 0.58],
      [x, z, 0.24, 0.435],
      [x, z, 1.08, 0.405],
      [x, z, 1.26, 0.21],
    ],
    0x414a43,
    8,
  )
  loft(
    m,
    [
      [x, z, 1.26, 0.101],
      [x, z, 12.76, 0.042],
    ],
    0xccc5af,
  )
  loft(
    m,
    [
      [x, z, 12.7, 0.07],
      [x, z, 12.82, 0.135],
      [x, z, 12.96, 0.04],
    ],
    0xd9a851,
  )
  const { face, panel } = storefront(m, x, z - 2180, 0, 1)
  panel(0, 0.4, 0.414, 0.396, 0.52, 0x927751, 0.044)
  // Share the wind folds between stripes; the canton occupies the first two folds.
  function flag(colors, h, height, fly, union = false) {
    const point = (i, r) => [
      (i * fly) / 5,
      h - (height * r) / colors.length - 0.027 * i,
      0.16 * Math.sin(i * 1.9),
    ]
    for (let r = 0; r < colors.length; r++)
      for (let i = 0; i < 5; i++) {
        face(
          [point(i, r), point(i + 1, r), point(i + 1, r + 1), point(i, r + 1)],
          union && r < 7 && i < 2 ? 0x30477c : colors[r],
        )
      }
  }
  flag(
    Array.from({ length: 13 }, (_, i) => (i % 2 ? 0xfff6e6 : 0xbf3442)),
    12.53,
    1.41,
    2.67,
    true,
  )
  flag(pride, 10.85, 1.27, 2.19)
}

export function christopherPark(m) {
  const start = m.indices.length
  // Stay inside all three drawn curbs, including at the narrow eastern point.
  paving(
    m,
    [
      [103, -4.8],
      [104, -6.6],
      [106, -6.9],
      [174.4, -19.72],
      [175.6, -19.2],
      [175.75, -17.5],
      [174.6, -16.33],
      [118, 10],
      [115, 11.1],
      [113, 10.5],
      [103.37, -2.35],
    ],
    0,
    0xb57963,
    -10,
  )
  m.walkIndex = m.indices.slice(start)
  bed(m, north, [
    [129.87, -7.54],
    [119.91, -5.19],
    [118.05, -5.23],
    [116.71, -4.97],
    [116.01, -4.5],
    [115.51, -3.53],
    [115.44, -2.51],
    [115.87, -1],
  ])
  bed(m, south, [
    [117.39, 1.59],
    [118, 2.44],
    [119.39, 3.62],
    [120.94, 4.42],
    [121.63, 4.54],
    [122.57, 4.53],
    [123.54, 4.16],
    [133.83, -0.72],
  ])
  bed(m, east, hollow.toReversed())
  // The narrow flagstone walk runs inside the otherwise planted east garden.
  paving(
    m,
    [
      [138.2, -2.77],
      [140.45, -5.51],
      [143.05, -6.99],
      [145.7, -7.91],
      [146.7, -9.62],
      [150.66, -10.53],
      [153.28, -12.19],
      [155.9, -12.05],
      [153.61, -11.36],
      [151, -9.74],
      [147.32, -8.93],
      [146.12, -7.08],
      [143.1, -6.13],
      [140.96, -4.85],
      [138.94, -2.37],
    ],
    0.13,
    0xbab29e,
    -10,
  )
  for (let i = 1; i < hollow.length - 1; i++) {
    const { panel } = span(m, hollow[i], hollow[i + 1])
    panel(-0.14, 1.34, 0.016, 0.018, 0.65, granite)
    pride.forEach((c, j) => panel(0.017, 1.96 - (j + 1) * 0.034, 0.02, 0.315, 0.034, c))
  }
  gate(m, south.at(-1), north[0], true)
  gate(m, north.at(-1), east[0])
  gate(m, east.at(-1), south[0])
  seats(m)
  figures(m)
  ellsworth(m)
}
