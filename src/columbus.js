import { Batch } from './tiles.js'
import { rad } from './geo.js'

// OpenFreeMap 14/4824 + 4825/6156, monument 6089474522. Local u across 59th,
// v down Eighth, h above the island. The pedestal faces Manhattan south.
// NYC Parks /parks/central-park/highlights/7738; NRHP 100003133 pp. 3–4
// and photographs (npgallery.nps.gov/pdfhost/docs/NRHP/Text/100003133.pdf).
// Interpret the carving, not a scan. Use the detailed 28' pedestal, 35' column
// and 12'9" marble figure, rounding the complete work to the reported 76'.
const x0 = 1857,
  z0 = -6025.85,
  deck = -0.69
const c = 0.87462,
  s = 0.4848,
  tau = Math.PI * 2
const marble = 0xf8f3e4,
  ivory = 0xe4ddcb,
  shadow = 0xbdb8ad,
  pink = 0xc7ae9f,
  granite = 0xd9c6b4,
  edge = 0xead8bd,
  bronze = 0x416261,
  patina = 0x769788,
  dark = 0x23383a,
  paving = 0xb4afaa,
  slate = 0x736e69,
  light = 0xffecae
const sides = [-1, 1]
const point = (r, a, h) => [r * Math.cos(a), r * Math.sin(a), h]
const add = (a, b) => a.map((x, i) => x + b[i])
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
const scale = (a, k) => a.map((x) => x * k)
const unit = (a) => scale(a, 1 / Math.hypot(...a))

export function columbusClearing(x, z) {
  return (x - x0) ** 2 + (z - z0) ** 2 < 33 ** 2
}

export function columbus() {
  const m = new Batch()
  const vertex = ([u, v, h], col, l = 1, k = 0) =>
    m.vertex(x0 + c * u - s * v, deck + h, z0 + s * u + c * v, col, l, k)
  function face(p, col, l, k) {
    const ix = p.map((q) => vertex(q, col, l, col === light ? 9 : k))
    for (let i = 2; i < ix.length; i++) m.indices.push(ix[0], ix[i - 1], ix[i])
  }
  function join(a, b, col, fluted = false) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length,
        angle = (tau * (i + 0.5)) / a.length
      face(
        [a[i], a[j], b[j], b[i]],
        col,
        0.81 + 0.23 * Math.sin(angle - 0.78) + (fluted ? (i % 2 ? 0.056 : -0.103) : 0),
      )
    }
  }
  // Each section is [centre u,v,h, transverse radius, depth, flute depth].
  function loft(col, sections, n = 10) {
    let last
    for (const [x, z, y, rx, rz = rx, fold = 0] of sections) {
      const row = Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n,
          f = i % 2 ? 1 - fold : 1
        return [x + rx * Math.cos(a) * f, z + rz * Math.sin(a) * f, y]
      })
      if (last) join(last, row, col, fold > 0)
      else face(row, col, 0.62)
      last = row
    }
    face(last, col)
  }
  function oval(col, [x, z, h], r, d, t, n = 8) {
    loft(
      col,
      [-1, -0.66, 0, 0.66, 1].map((u) => {
        const f = Math.sqrt(1 - 0.94 * u * u)
        return [x, z, h + t * u, r * f, d * f]
      }),
      n,
    )
  }
  // Tapered sweep through joints. Keep the local axes coherent around a bend.
  function carve(col, path, n = 6) {
    let axis, last
    for (let i = 0; i < path.length; i++) {
      const [x, z, y, r, d = r] = path[i]
      const a = path[i - 1] ?? path[0],
        b = path[i + 1] ?? path[i]
      const dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      axis ??= Math.abs(dir[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0]
      const side = unit(cross(dir, axis))
      axis = cross(side, dir)
      const row = Array.from({ length: n }, (_, j) => {
        const f = (tau * j) / n
        return add([x, z, y], add(scale(axis, d * Math.cos(f)), scale(side, r * Math.sin(f))))
      })
      if (last) join(last, row, col)
      else face(row, col, 0.65)
      last = row
    }
    face(last, col)
  }
  function box(col, x, z, y, w, d, h) {
    const base = [
      [w, d],
      [-w, d],
      [-w, -d],
      [w, -d],
    ].map(([a, b]) => [x + a / 2, z + b / 2, y])
    const top = base.map(([a, b]) => [a, b, y + h])
    join(base, top, col)
    face(top, col)
  }

  function portrait() {
    // Narrow jaw and overhanging brow. Turn the head slightly to his left.
    const chin = 22.46
    const head = (x, z, y, r, d) => [
      -0.09 + 0.932 * x + 0.362 * z,
      0.06 - 0.362 * x + 0.932 * z,
      chin + y,
      r,
      d,
    ]
    loft(marble, [
      head(0, 0, -0.15, 0.18, 0.17),
      head(0, 0, 0.15, 0.145, 0.14),
      head(0, 0, 0.35, 0.16, 0.14),
    ])
    loft(
      marble,
      [
        head(0, 0.163, 0, 0.073, 0.06),
        head(0, 0.083, 0.058, 0.138, 0.16),
        head(0, 0.03, 0.176, 0.204, 0.216),
        head(0, 0.014, 0.245, 0.204, 0.191),
        head(0, 0.012, 0.296, 0.21, 0.221),
        head(0, 0.018, 0.431, 0.19, 0.191),
      ],
      14,
    )
    loft(
      marble,
      [
        head(0, 0.245, 0.133, 0.031, 0.037),
        head(0, 0.26, 0.173, 0.049, 0.069),
        head(0, 0.2, 0.289, 0.033, 0.047),
      ],
      6,
    )
    for (const sign of sides) {
      carve(shadow, [
        head(0.022 * sign, 0.235, 0.224, 0.012),
        head(0.082 * sign, 0.208, 0.236, 0.021),
        head(0.155 * sign, 0.151, 0.244, 0.007),
      ])
      carve(ivory, [
        head(0.017 * sign, 0.219, 0.271, 0.024),
        head(0.107 * sign, 0.204, 0.29, 0.032),
        head(0.177 * sign, 0.12, 0.258, 0.012),
      ])
      oval(ivory, head(0.204 * sign, 0.01, 0.158), 0.038, 0.046, 0.077)
    }
    carve(shadow, [
      head(-0.067, 0.223, 0.096, 0.006),
      head(0, 0.254, 0.108, 0.012),
      head(0.069, 0.215, 0.095, 0.005),
    ])
    carve(ivory, [
      head(-0.05, 0.23, 0.077, 0.007),
      head(0, 0.246, 0.081, 0.013),
      head(0.062, 0.225, 0.078, 0.008),
    ])
    for (let i = 0; i < 10; i++) {
      const a = 0.25 - ((Math.PI + 0.5) * i) / 9,
        x = 0.22 * Math.cos(a),
        z = 0.22 * Math.sin(a)
      carve(i % 2 ? ivory : shadow, [
        head(x, z, 0.335, 0.059),
        head(x * 0.93, z, 0.198, 0.074),
        head(x * 1.12, z, 0.073, 0.064),
        head(x, z + 0.033, -0.027, 0.079),
        head(x * 0.8, z + 0.061, -0.09, 0.029),
      ])
    }
    loft(ivory, [
      head(0, 0, 0.31, 0.238, 0.263),
      head(0, 0, 0.35, 0.244, 0.29),
      head(0, -0.021, 0.4, 0.262, 0.28),
    ])
    carve(ivory, [
      head(-0.234, 0.087, 0.363, 0.013),
      head(-0.14, 0.242, 0.359, 0.025),
      head(0, 0.303, 0.378, 0.022),
      head(0.142, 0.239, 0.376, 0.029),
      head(0.246, 0.071, 0.383, 0.012),
    ])
    loft(
      marble,
      [
        head(0, -0.01, 0.345, 0.242, 0.28),
        head(0, -0.042, 0.56, 0.329, 0.294),
        head(0, -0.06, 0.646, 0.279, 0.245),
        head(0, -0.065, 0.705, 0.117, 0.127),
      ].map((p) => [...p, 0.085]),
      24,
    )
  }

  function admiral() {
    const y = 19.28
    // Left leg advanced over the rim, right knee bent; slippers and hose.
    for (const k of sides) {
      const v = k * 0.228
      loft(ivory, [
        [0.23 * k, v + 0.085, y, 0.136, 0.271],
        [0.245 * k, v + 0.104, y + 0.074, 0.143, 0.283],
        [0.214 * k, v, y + 0.175, 0.094, 0.137],
      ])
      loft(marble, [
        [0.21 * k, v, 19.39, 0.096, 0.115],
        [0.23 * k, v, 19.57, 0.098, 0.12],
        [0.248 * k, v - 0.037, 19.98, 0.156, 0.178],
        [0.232 * k, v, 20.31, 0.132, 0.145],
        [0.205 * k, v + 0.065, 20.54, 0.167, 0.182],
        [0.18 * k, 0, 21.2, 0.199, 0.25],
      ])
    }
    // Rock and rope at the stern, with the hidden end of the tiller.
    loft(
      shadow,
      [
        [0, -0.28, y, 0.435, 0.28],
        [0.073, -0.342, 19.54, 0.319, 0.202],
        [-0.071, -0.33, 20.29, 0.27, 0.17],
      ],
      9,
    )
    carve(shadow, [
      [-0.06, -0.34, 19.42, 0.144],
      [-0.53, -0.436, 20.86, 0.112],
      [-0.61, -0.4, 21, 0.1],
    ])
    carve(ivory, [
      [-0.96, -0.16, 20.83, 0.055],
      [-0.79, -0.18, 20.84, 0.084],
      [-0.36, -0.48, 20.98, 0.116],
    ])
    loft(
      ivory,
      [
        [0.07, 0.053, 20.41, 0.55, 0.463, 0.13],
        [0.035, 0.045, 20.91, 0.529, 0.413, 0.15],
        [0.05, 0, 21.52, 0.407, 0.323, 0.13],
        [0.028, 0, 21.604, 0.4, 0.327, 0.05],
      ],
      40,
    )
    loft(
      marble,
      [
        [0.051, 0, 21.54, 0.398, 0.332],
        [0.023, 0.003, 21.792, 0.415, 0.304],
        [-0.012, 0.013, 22.05, 0.477, 0.348],
        [-0.06, 0.002, 22.259, 0.481, 0.29],
        [-0.079, 0.01, 22.35, 0.259, 0.207],
      ],
      16,
    )
    for (const h of [21.557, 22.105, 22.166, 22.237])
      loft(
        h === 21.557 ? shadow : ivory,
        [
          [0, 0.041, h, 0.411, 0.318],
          [0, 0.043, h + 0.028, 0.422, 0.323],
        ],
        16,
      )
    // Open cloak: fluted cross-sections drape behind the legs and curve back
    // to two unequal hems. The folded facing stands proud of the pleats.
    const rows = [
      [19.89, 0.659, 0.48, -0.058, 0.1, 0.24],
      [20.68, 0.64, 0.51, -0.028, 0.36, 0.37],
      [21.54, 0.532, 0.456, -0.019, 0.46, 0.78],
      [22.07, 0.586, 0.402, 0, 0.44, 0.6],
      [22.254, 0.5, 0.313, -0.034, 0.44, 0.45],
      [22.396, 0.283, 0.232, -0.043, 0.64, 0.52],
    ]
    let prev
    for (const [h, w, d, x, right, left] of rows) {
      const row = Array.from({ length: 37 }, (_, i) => {
        const a = Math.PI / 2 + right + ((tau - right - left) * i) / 36,
          f = i % 2 ? 0.888 : 1
        return [
          x + w * Math.cos(a) * f,
          d * Math.sin(a) * f,
          h + (h < 20 ? 0.091 * Math.sin(3 * a) + 0.066 * Math.cos(a) : 0),
        ]
      })
      if (prev)
        for (let i = 1; i < row.length; i++)
          face(
            [prev[i - 1], prev[i], row[i], row[i - 1]],
            ivory,
            0.71 + 0.16 * (i % 2) - 0.101 * Math.cos((tau * i) / 36),
          )
      prev = row
    }
    for (const k of sides) {
      carve(
        marble,
        rows.map(([h, w, d, x, r, l], i) => {
          const a = k > 0 ? l : r
          return [
            x + k * w * Math.sin(a),
            d * Math.cos(a),
            h,
            [0.022, 0.034, 0.063, 0.106, 0.129, 0.073][i],
          ]
        }),
        8,
      )
    }
    // Slashed puff sleeves, low right hand resting on the tiller, left elbow out.
    loft(
      ivory,
      [
        [-0.745, -0.099, 21.43, 0.12, 0.15],
        [-0.732, -0.081, 21.59, 0.19, 0.213, 0.149],
        [-0.62, -0.061, 21.94, 0.186, 0.222, 0.149],
        [-0.46, 0, 22.273, 0.116, 0.16],
      ],
      16,
    )
    carve(marble, [
      [-0.712, -0.107, 21.56, 0.122],
      [-0.721, -0.176, 21.3, 0.128],
      [-0.783, -0.187, 20.965, 0.08],
    ])
    oval(ivory, [-0.809, -0.172, 20.914], 0.117, 0.11, 0.098)
    loft(
      ivory,
      [
        [0.786, 0.089, 21.721, 0.143, 0.179],
        [0.733, 0.04, 21.829, 0.222, 0.232, 0.188],
        [0.566, 0.015, 22.154, 0.202, 0.224, 0.148],
        [0.39, 0, 22.308, 0.116, 0.132],
      ],
      16,
    )
    carve(marble, [
      [0.78, 0.056, 21.823, 0.138],
      [0.827, 0.094, 21.702, 0.123],
      [0.689, 0.241, 21.623, 0.128],
      [0.503, 0.354, 21.536, 0.088],
    ])
    carve(ivory, [
      [0.551, 0.378, 21.546, 0.101],
      [0.491, 0.408, 21.522, 0.105],
    ])
    carve(marble, [
      [0.487, 0.391, 21.522, 0.084],
      [0.355, 0.432, 21.511, 0.106, 0.062],
    ])
    for (let i = 0; i < 4; i++) {
      const h = 21.56 - 0.044 * i
      carve(
        marble,
        [
          [0.389, 0.454, h, 0.027],
          [0.292 + 0.013 * i, 0.471, h + 0.012, 0.025],
          [0.203 + 0.019 * i, 0.444, h - 0.032, 0.013],
        ],
        5,
      )
      const x = -0.896 + i * 0.046
      carve(
        marble,
        [
          [x, -0.123, 20.939, 0.028],
          [x, -0.084, 20.872, 0.029],
          [x, -0.101, 20.819, 0.018],
        ],
        5,
      )
    }
    portrait()
  }

  function ship(k, y) {
    // Cutwater, three bronze rams, curled stem and open rails.
    loft(
      bronze,
      [
        [0.663 * k, 0, y - 0.231, 0.211, 0.12],
        [0.77 * k, 0, y - 0.164, 0.389, 0.219],
        [0.94 * k, 0, y + 0.004, 0.432, 0.264],
        [0.849 * k, 0, y + 0.169, 0.367, 0.267],
      ],
      12,
    )
    for (let i = 0; i < 3; i++)
      carve(
        i === 2 ? patina : dark,
        [
          [0.95 * k, 0, y - 0.11 + i * 0.094, 0.061, 0.213],
          [(1.48 - i * 0.04) * k, 0, y - 0.081 + i * 0.094, 0.012, 0.067],
        ],
        4,
      )
    for (const j of sides) {
      carve(
        dark,
        [
          [0.536 * k, 0.233 * j, y + 0.158, 0.03],
          [1.178 * k, 0.182 * j, y + 0.179, 0.028],
          [1.213 * k, 0.122 * j, y + 0.21, 0.017],
        ],
        4,
      )
      carve(
        bronze,
        [
          [0.562 * k, 0.193 * j, y + 0.264, 0.021],
          [0.888 * k, 0.18 * j, y + 0.256, 0.022],
          [0.92 * k, 0.162 * j, y + 0.134, 0.018],
        ],
        4,
      )
    }
    const stem = [[0.872 * k, 0, y + 0.142, 0.088]]
    for (let i = 0; i <= 9; i++) {
      const a = -1.36 + 0.568 * i,
        r = 0.191 - i * 0.016
      stem.push([(1.034 + r * Math.cos(a)) * k, 0, y + 0.352 + r * Math.sin(a), 0.065 - i * 0.004])
    }
    carve(bronze, stem)
  }
  function anchor(sign, y, r) {
    const z = (r + 0.042) * sign
    carve(dark, [
      [0, z, y - 0.702, 0.057],
      [0, z, y + 0.465, 0.034],
    ])
    for (const k of sides) {
      carve(bronze, [
        [0, z, y - 0.642, 0.063],
        [0.259 * k, z - 0.04 * sign, y - 0.558, 0.042],
        [0.392 * k, z - 0.12 * sign, y - 0.454, 0.045],
      ])
      carve(
        dark,
        [
          [0.336 * k, z - 0.079 * sign, y - 0.527, 0.09],
          [0.427 * k, z - 0.146 * sign, y - 0.313, 0.008],
        ],
        4,
      )
    }
    const loop = [],
      rope = []
    for (let i = 0; i <= 12; i++) {
      const a = (tau * i) / 12
      loop.push([0.08 * Math.cos(a), z, y + 0.56 + 0.098 * Math.sin(a), 0.027])
      rope.push([
        0.045 * Math.sin(2 * a),
        z + (0.028 + 0.054 * Math.cos(2 * a)) * sign,
        y - 0.528 + i * 0.082,
        0.02,
      ])
    }
    carve(dark, loop, 5)
    carve(patina, rope, 5)
  }
  function dedication() {
    // Small cast capitals projected onto the shaft; pairs are pen coordinates.
    const letters = {
      A: '001220 0121',
      C: '22020020',
      R: '000222211120',
      I: '1012',
      S: '220201212000',
      T: '0222 1210',
      O: '0002222000',
      F: '000222 0121',
      L: '020020',
      M: '0002112220',
      B: '0002222101 212000',
    }
    function word(str, y) {
      const pt = (u, v) => point(0.69, Math.PI / 2 - u * 0.189, y + v * 0.066)
      for (let j = 0; j < str.length; j++) {
        const glyph = letters[str[j]]
        if (!glyph) continue
        for (const stroke of glyph.split(' '))
          for (let i = 2; i < stroke.length; i += 2) {
            const a = j - str.length / 2 + 0.19 + stroke[i - 2] * 0.31,
              b = +stroke[i - 1],
              x = j - str.length / 2 + 0.19 + stroke[i] * 0.31,
              z = +stroke[i + 1]
            const t = 0.084 / Math.hypot(x - a, z - b),
              dx = (z - b) * t,
              dz = -(x - a) * t
            face([pt(a + dx, b + dz), pt(x + dx, z + dz), pt(x - dx, z - dz), pt(a - dx, b - dz)], dark)
          }
      }
    }
    word('A', 13.55)
    word('CRISTOFORO COLOMBO', 12.89)
  }
  function shaft() {
    const course = (col, rows, n = 24) =>
      loft(
        col,
        rows.map(([h, r]) => [0, 0, h, r]),
        n,
      )
    box(granite, 0, 0, 8.02, 2.26, 2.26, 0.29)
    for (const x of sides)
      for (const z of sides) {
        const fixture = [x * 0.976, z * 0.976]
        loft(
          dark,
          [
            [...fixture, 8.31, 0.101],
            [...fixture, 8.416, 0.092],
          ],
          6,
        )
        loft(
          light,
          [
            [...fixture, 8.416, 0.078],
            [...fixture, 8.428, 0.071],
          ],
          6,
        )
      }
    course(pink, [
      [8.31, 1.002],
      [8.463, 0.996],
      [8.52, 0.749],
    ])
    course(granite, [
      [8.52, 0.786],
      [8.602, 0.855],
      [8.691, 0.828],
      [8.752, 0.718],
    ])
    course(
      granite,
      [
        [8.752, 0.737],
        [17.21, 0.611],
      ],
      40,
    )
    for (const sign of sides) {
      for (const h of [11.33, 13.319, 15.309]) ship(sign, h)
      anchor(sign, 11.286, 0.703)
      anchor(sign, 15.35, 0.648)
    }
    dedication()
    course(pink, [
      [17.21, 0.642],
      [17.291, 0.711],
      [17.35, 0.72],
      [17.38, 0.66],
      [17.541, 0.69],
      [17.756, 0.862],
    ])
    course(edge, [
      [17.756, 0.889],
      [17.828, 0.924],
      [17.91, 0.949],
    ])
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24
      carve(
        granite,
        [
          [...point(0.687, a, 17.56), 0.051],
          [...point(0.82, a, 17.684), 0.086],
          [...point(0.862, a, 17.755), 0.043],
        ],
        5,
      )
    }
    box(granite, 0, 0, 17.91, 1.942, 1.942, 0.108)
    box(edge, 0, 0, 18.018, 2.041, 2.041, 0.076)
    course(pink, [
      [18.094, 0.714],
      [18.222, 0.714],
      [18.26, 0.589],
      [18.307, 0.609],
      [18.362, 0.528],
      [18.983, 0.537],
      [19.012, 0.645],
    ])
    course(ivory, [
      [19.012, 0.649],
      [19.071, 0.654],
      [19.085, 0.569],
      [19.28, 0.555],
    ])
  }

  function socle() {
    // Broad chamfered octagons below the square die.
    function course(col, levels) {
      let last
      for (const [h, r, a] of levels) {
        const row = [
          [r, a],
          [a, r],
          [-a, r],
          [-r, a],
          [-r, -a],
          [-a, -r],
          [a, -r],
          [r, -a],
        ].map(([x, z]) => [x, z, h])
        if (last) join(last, row, col)
        last = row
      }
      face(last, col)
    }
    course(pink, [
      [0, 5.977, 3.39],
      [0.192, 5.977, 3.39],
    ])
    course(granite, [
      [0.192, 5.458, 3.012],
      [0.383, 5.458, 3.012],
    ])
    course(pink, [
      [0.383, 4.956, 2.735],
      [0.577, 4.956, 2.735],
    ])
    course(granite, [
      [0.577, 4.429, 2.463],
      [0.769, 4.429, 2.463],
    ])
    course(pink, [
      [0.769, 3.741, 2.103],
      [1.245, 3.741, 2.103],
    ])
    course(granite, [
      [1.245, 2.947, 1.827],
      [1.631, 2.947, 1.827],
      [1.736, 2.863, 1.817],
      [1.901, 2.785, 1.81],
    ])
    course(edge, [
      [1.901, 2.821, 1.817],
      [1.966, 2.834, 1.817],
      [2.039, 2.708, 1.79],
    ])
    course(granite, [
      [2.039, 2.708, 1.79],
      [3.256, 2.708, 1.79],
      [3.34, 2.823, 1.863],
    ])
    course(edge, [
      [3.34, 2.864, 1.888],
      [3.525, 2.864, 1.888],
    ])
  }

  function pedestal() {
    box(granite, 0, 0, 3.525, 3.579, 3.579, 1.304)
    box(pink, 0, 0, 4.829, 3.13, 3.13, 0.132)
    box(granite, 0, 0, 4.961, 2.501, 2.501, 2.489)
    for (const k of sides) {
      // Recessed ashlar panels and the two inscription faces.
      for (const j of sides) {
        box(edge, 1.121 * j, 1.26 * k, 5.168, 0.094, 0.05, 1.86)
        box(edge, 1.26 * k, 1.121 * j, 5.168, 0.05, 0.094, 1.86)
      }
      for (const y of [5.143, 7.031]) {
        box(edge, 0, 1.26 * k, y, 2.328, 0.053, 0.073)
        box(edge, 1.26 * k, 0, y, 0.053, 2.328, 0.073)
      }
      for (const [h, r] of [
        [2.198, 2.718],
        [3.687, 1.8],
      ]) {
        for (let i = 0; i < 8; i++) {
          const w = [1.126, 1.525, 1.844, 1.361, 1.05, 1.536, 1.794, 2.29][i]
          box(slate, r * k, 0, h + i * 0.115, 0.027, w, i === 7 ? 0.057 : 0.024)
        }
      }
    }
    for (const [h, w, d, col] of [
      [7.217, 2.724, 0.071, edge],
      [7.45, 2.803, 0.099, pink],
      [7.549, 3.016, 0.098, granite],
      [7.647, 3.335, 0.204, edge],
      [7.851, 2.81, 0.169, pink],
    ])
      box(col, 0, 0, h, w, w, d)
    for (let i = 0; i < 4; i++)
      for (let j = -2; j <= 2; j++) {
        const a = (i * Math.PI) / 2
        const p = (u, y) => [
          1.61 * Math.cos(a) - u * Math.sin(a),
          1.61 * Math.sin(a) + u * Math.cos(a),
          y,
        ]
        for (let k = -2; k <= 2; k++) {
          const u = 0.651 * j + 0.038 * k
          face(
            [p(u - 0.04, 7.841), p(u + 0.04, 7.841), p(u + k * 0.084, 8.072 - 0.069 * Math.abs(k))],
            bronze,
          )
        }
      }
  }

  function genius() {
    // Weight on the right foot; left hand on the sphere, head bowed.
    for (const k of sides) {
      oval(ivory, [0.144 * k - 0.156, 2.492, 3.621], 0.12, 0.203, 0.096)
      carve(marble, [
        [0.151 * k - 0.171, 2.399, 3.615, 0.071],
        [0.229 * k - 0.194, 2.32, 3.956, 0.114],
        [0.298 * k - 0.208, 2.38 + (k > 0 ? 0.142 : 0), 4.22, 0.136],
        [0.206 * k - 0.287, 2.142, 4.774, 0.204],
      ])
    }
    loft(
      ivory,
      [
        [-0.32, 2.138, 4.035, 0.31, 0.332, 0.22],
        [-0.289, 2.196, 4.511, 0.469, 0.328, 0.15],
        [-0.311, 2.095, 4.93, 0.423, 0.332, 0.19],
        [-0.29, 2.086, 5.189, 0.298, 0.268, 0.12],
      ],
      20,
    )
    for (let i = 0; i < 4; i++)
      carve(i % 2 ? ivory : marble, [
        [-0.716, 2.14, 4.572 + i * 0.108, 0.061],
        [-0.529, 2.478, 4.423 + i * 0.137, 0.092],
        [-0.111, 2.493, 4.771 + i * 0.112, 0.063],
        [0.108, 2.236, 5.128 + i * 0.091, 0.032],
      ])
    loft(marble, [
      [-0.328, 2.101, 5.039, 0.291, 0.25],
      [-0.274, 2.142, 5.373, 0.266, 0.248],
      [-0.213, 2.207, 5.717, 0.373, 0.264],
      [-0.176, 2.224, 5.886, 0.464, 0.214],
      [-0.157, 2.286, 5.996, 0.241, 0.157],
    ])
    carve(ivory, [
      [-0.617, 2.17, 5.848, 0.171],
      [-0.778, 2.284, 5.362, 0.137],
      [-0.889, 2.349, 4.917, 0.091],
      [-0.863, 2.438, 4.765, 0.084],
    ])
    carve(marble, [
      [0.192, 2.161, 5.921, 0.172],
      [0.388, 2.321, 5.819, 0.139],
      [0.59, 2.499, 5.746, 0.086],
    ])
    for (let j = -2; j <= 2; j++) {
      carve(
        marble,
        [
          [0.593, 2.489, 5.745, 0.044],
          [0.583 + j * 0.06, 2.621, 5.742, 0.032],
          [0.601 + j * 0.078, 2.732, 5.638, 0.014],
        ],
        4,
      )
      carve(
        ivory,
        [
          [-0.847 + j * 0.036, 2.449, 4.838, 0.024],
          [-0.832 + j * 0.04, 2.503, 4.681, 0.018],
        ],
        4,
      )
    }
    carve(ivory, [
      [-0.15, 2.203, 5.84, 0.162],
      [-0.088, 2.41, 6.09, 0.133],
    ])
    oval(marble, [-0.046, 2.503, 6.068], 0.226, 0.244, 0.264, 10)
    carve(ivory, [
      [0.018, 2.681, 6.066, 0.043],
      [0.034, 2.759, 5.951, 0.026],
    ])
    for (const k of sides)
      carve(shadow, [
        [0.031 + k * 0.035, 2.718, 6.02, 0.012],
        [0.026 + k * 0.133, 2.67, 6.057, 0.019],
      ])
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11
      oval(
        j % 2 ? ivory : shadow,
        [-0.068 + 0.198 * Math.cos(a), 2.466 + 0.191 * Math.sin(a), 6.189 - 0.083 * Math.cos(a * 3)],
        0.094,
        0.117,
        0.128,
        6,
      )
    }
    oval(ivory, [-0.095, 2.422, 6.284], 0.211, 0.201, 0.099)
    // Tall folded wings: quills turn inward near the tip.
    for (const k of sides) {
      const x = -0.239
      loft(
        ivory,
        [
          [x + k * 0.926, 2.037, 4.69, 0.064, 0.081],
          [x + k * 0.814, 1.976, 5.661, 0.33, 0.145],
          [x + k * 0.689, 1.96, 6.119, 0.399, 0.184],
          [x + k * 0.411, 1.98, 6.51, 0.205, 0.159],
          [x + k * 0.344, 2.005, 6.651, 0.063, 0.067],
        ],
        8,
      )
      for (let j = 0; j < 7; j++) {
        const w = 0.644 + j * 0.081
        carve(
          j % 2 ? marble : ivory,
          [
            [x + k * w, 2.062, 5.831 - j * 0.017, 0.064],
            [x + k * (w - 0.062), 2.158, 5.212, 0.09],
            [x + k * (w - 0.105), 2.195, 4.762 - j * 0.053, 0.048],
            [x + k * (w - 0.241), 2.278, 4.541 - j * 0.052, 0.009],
          ],
          5,
        )
      }
    }
    // Swag beneath the globe and its projecting inclined equator.
    loft(
      ivory,
      [
        [0.607, 2.024, 3.533, 0.429, 0.427, 0.173],
        [0.669, 2.158, 4.229, 0.341, 0.315, 0.16],
        [0.624, 2.231, 4.925, 0.242, 0.281, 0.23],
      ],
      22,
    )
    for (let j = 0; j < 3; j++)
      carve(marble, [
        [0.321 + j * 0.149, 2.442, 3.62, 0.054],
        [0.491 + j * 0.142, 2.451, 4.135, 0.083],
        [0.732 + j * 0.098, 2.349, 4.771, 0.025],
      ])
    const globe = [0.589, 2.305, 5.289]
    oval(marble, globe, 0.445, 0.445, 0.445, 16)
    for (const meridian of [true, false]) {
      const ring = []
      for (let i = 0; i <= 28; i++) {
        const a = (tau * i) / 28,
          r = meridian ? 0.45 : 0.502,
          v = Math.cos(a) * r
        const p = meridian
          ? [v * 0.344, 0.45 * Math.sin(a), v * 0.939]
          : [v * 0.939, r * Math.sin(a), -v * 0.344]
        ring.push([...add(globe, p), meridian ? 0.017 : 0.03])
      }
      carve(shadow, ring, 4)
    }
  }

  function eagle() {
    // Reverse of the pedestal. A long low wing, the other curled over a shield.
    oval(bronze, [0.022, -1.623, 5.293], 0.272, 0.313, 0.463)
    carve(bronze, [
      [0.017, -1.697, 5.496, 0.191],
      [0.051, -1.906, 5.764, 0.124],
      [0.131, -1.994, 5.769, 0.09],
    ])
    carve(patina, [
      [0.136, -1.994, 5.773, 0.068],
      [0.226, -2.057, 5.743, 0.047],
      [0.219, -2.092, 5.681, 0.008],
    ])
    for (const k of sides) {
      const z = k === 1 ? -1.846 : -1.761
      oval(dark, [k * 0.413, z, 4.947], 0.343, 0.09, 0.39)
      oval(bronze, [k * 0.413, z - 0.073, 4.947], 0.298, 0.073, 0.337)
      if (k === 1) {
        box(patina, 0.413, z - 0.149, 4.73, 0.057, 0.022, 0.434)
        box(patina, 0.413, z - 0.147, 4.956, 0.401, 0.023, 0.053)
      } else {
        for (let i = -2; i <= 2; i++)
          box(patina, -0.413 + 0.067 * i, z - 0.149, 4.777, 0.029, 0.022, 0.234)
        box(patina, -0.413, z - 0.147, 5.047, 0.376, 0.023, 0.038)
      }
      for (let j = 0; j < 7; j++) {
        const y = 5.568 - j * 0.049
        carve(
          j % 2 ? bronze : patina,
          [
            [0.127 * k, -1.509, y, 0.093],
            [0.603 * k, -1.596, y + 0.123, 0.143],
            [0.842 * k, -1.803, y - 0.086, 0.118],
            k === 1
              ? [1.42 - 0.075 * j, -1.866, 4.876 - 0.067 * j, 0.017]
              : [-0.722 + j * 0.043, -2.007, 5.128 - 0.022 * j, 0.017],
          ],
          5,
        )
      }
      for (let j = 0; j < 3; j++)
        carve(
          bronze,
          [
            [k * 0.068, -1.749, 5.288, 0.072],
            [k * (j + 1) * 0.108, -1.923, 4.539 + j * 0.066, 0.026],
          ],
          4,
        )
    }
  }

  function reliefs() {
    for (const k of sides) {
      box(dark, 0, k * 2.728, 2.186, 3.119, 0.055, 0.898)
      for (const y of [2.125, 3.081]) box(edge, 0, k * 2.74, y, 3.238, 0.122, 0.073)
      for (const j of sides) box(edge, j * 1.581, k * 2.734, 2.188, 0.089, 0.124, 0.898)
      for (let j = -8; j <= 8; j++) {
        const x = j * 0.174
        face(
          [
            [x - 0.128, k * 2.77, 2.205],
            [x + 0.128, k * 2.77, 2.205],
            [x + 0.11, k * 2.848, 2.28],
            [x - 0.049, k * 2.761, 2.341],
          ],
          bronze,
        )
      }
    }
    // Fleet sailing from Spain, and the landing party on the opposite panel.
    for (const x of [-0.925, 0, 0.925]) {
      loft(
        bronze,
        [
          [x, -2.777, 2.294, 0.209, 0.041],
          [x, -2.799, 2.405, 0.368, 0.058],
        ],
        6,
      )
      for (const u of [x - 0.152, x + 0.129]) {
        box(patina, u, -2.787, 2.391, 0.019, 0.03, 0.567)
        face(
          [
            [u - 0.111, -2.78, 2.499],
            [u + 0.126, -2.779, 2.481],
            [u + 0.104, -2.86, 2.806],
            [u - 0.102, -2.78, 2.854],
          ],
          patina,
        )
        face(
          [
            [u, -2.8, 2.948],
            [u + 0.17, -2.866, 2.908],
            [u, -2.8, 2.891],
          ],
          bronze,
        )
      }
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.221,
        z = 2.798 + 0.025 * Math.cos(i),
        y = 2.779 + 0.095 * Math.cos(i * 2)
      loft(
        i % 2 ? bronze : patina,
        [
          [x, z, 2.288, 0.109, 0.074],
          [x - 0.034, z, y - 0.107, 0.084, 0.052],
          [x, z, y - 0.066, 0.032, 0.035],
        ],
        6,
      )
      oval(bronze, [x, z, y], 0.059, 0.062, 0.071, 5)
    }
    box(patina, 0.106, 2.896, 2.299, 0.022, 0.021, 0.721)
    face(
      [
        [0.106, 2.896, 3.02],
        [0.441, 2.911, 2.989],
        [0.461, 2.912, 2.891],
        [0.106, 2.896, 2.918],
      ],
      bronze,
    )
  }

  // Basin endpoints from water 11131172652, 11131172542 and 11131172602,
  // clockwise on the screen when looking up the avenue. Preserve the
  // three openings in pedestrian island 148882943. WET, The Heart of the City,
  // watershapes.com/the-heart-of-the-city/ (terraces, jets and planting).
  const arcs = [
    [38, 128],
    [149, 245],
    [266, 377],
  ].map((pair) => pair.map((a) => (a - 29.02) * rad))
  const ring = (r, a, h) => add(point(r, a, h), [0, -0.55, 0])
  function strip(a, b, n, r, h, s, y, col, k = 0) {
    let lastInner, lastOuter
    for (let i = 0; i <= n; i++) {
      const p = a + (i * (b - a)) / n,
        shade = 1 + 0.047 * Math.cos(i * 7.832 + r)
      const inner = vertex(ring(r, p, h), col, shade, k),
        outer = vertex(ring(s, p, y), col, shade, k)
      if (i) m.quad(lastInner, inner, outer, lastOuter)
      lastInner = inner
      lastOuter = outer
    }
  }
  function plaza() {
    // Fan of sawn stone with charcoal inlays at the long joints.
    const center = vertex(ring(0, 0, 0), paving)
    for (let i = 0; i < 120; i++) {
      const a = (i * tau) / 120,
        b = a + tau / 120
      m.indices.push(center, vertex(ring(6.874, a, 0), paving), vertex(ring(6.874, b, 0), paving))
      for (const [r, t, col] of [
        [6.874, 7.085, slate],
        [7.085, 8.432, paving],
        [8.432, 9.837, 0xada69d],
        [9.837, 11.373, paving],
        [11.373, 11.485, slate],
        [11.485, 12.762, paving],
        [12.762, 14.488, 0xa8a199],
        [14.488, 22.185, paving],
        [22.185, 22.399, slate],
        [22.399, 31.136, paving],
        [31.136, 32.312, 0x89827a],
      ]) {
        const colLight = 0.96 + 0.061 * Math.sin(i * 8.98 + r)
        face([ring(r, a, 0), ring(r, b, 0), ring(t, b, 0), ring(t, a, 0)], col, colLight, -0.75)
      }
      face(
        [ring(32.312, a, 0), ring(32.312, b, 0), ring(32.312, b, -1.31), ring(32.312, a, -1.31)],
        slate,
      )
    }
    for (let i = 0; i < 24; i++)
      strip((i * tau) / 24, (i * tau) / 24 + 0.004, 1, 7.084, 0.009, 14.466, 0.009, slate)
    for (const [a, b] of arcs) {
      // Carve three shallow overflows into dark stone; the inner rim is a
      // solid continuous seat, so collision needs neither jets nor canopy.
      strip(a, b, 32, 13.177, 0, 13.177, 0.457, slate)
      strip(a, b, 32, 13.177, 0.457, 14.413, 0.457, 0x958678)
      strip(a, b, 32, 14.413, 0.457, 14.413, 0.118, dark)
      for (let j = 0; j < 3; j++) {
        const r = 14.413 + j * 2.64,
          h = 0.118 + j * 0.327
        strip(a, b, 32, r, h, r + 2.58, h, 0x4699ab, 3)
        strip(a, b, 32, r + 2.58, h, r + 2.64, h + 0.327, 0x84c9ce)
        strip(a, b, 32, r + 2.531, h + 0.008, r + 2.61, h + 0.008, 0xc7eef0, 9)
      }
      strip(a, b, 32, 22.333, 1.099, 22.616, 1.099, edge)
      // Three rings of low evergreen hedges, flower borders and coping.
      strip(a, b, 32, 22.616, 1.099, 27.38, 0.831, 0x487646, 8)
      strip(a, b, 32, 27.38, 0.831, 29.726, 0.622, 0x74953d, 8)
      strip(a, b, 32, 29.726, 0.622, 31.024, 0.466, 0x5a7b42, 8)
      strip(a, b, 32, 31.024, 0.466, 31.024, 0, slate)
      strip(a, b, 32, 30.961, 0.478, 31.242, 0.478, granite)
      strip(a, b, 32, 31.242, 0.478, 31.242, 0, slate)
      for (const t of [a, b]) {
        const u = t + (t === a ? -0.016 : 0.016)
        const cap = [
          [13.177, 0.457],
          [14.413, 0.457],
          [22.333, 1.171],
          [24.35, 1.171],
          [31.242, 0.478],
        ]
        for (const [r, h] of [cap[0], cap.at(-1)]) strip(t, u, 1, r, 0, r, h, slate)
        for (let j = 1; j < cap.length; j++) {
          const [r, h] = cap[j - 1],
            [s, y] = cap[j]
          for (const p of [t, u])
            face([ring(r, p, 0), ring(s, p, 0), ring(s, p, y), ring(r, p, h)], slate)
          strip(t, u, 1, r, h, s, y, granite)
        }
      }
    }
  }

  function jets(a, b) {
    for (let i = 0; i < 33; i++) {
      const theta = a + ((b - a) * (i + 1)) / 34,
        high = i % 2 === 0
      const r = high ? 21.407 : 18.673,
        h = high ? 0.799 : 0.472
      const wave = 0.5 + 0.5 * Math.sin((7 * i) / 33 + 0.49)
      const height = high ? 1.37 + 0.743 * wave : 0.691 + 0.39 * wave
      const reach = high ? 5.656 : 3.361
      const end = r - reach
      // Staggered tiers catch light on opposite sides. The arch is one frozen
      // instant; the water shader supplies the changing reflections below it.
      let prev
      for (let j = 0; j <= 8; j++) {
        const t = j / 8,
          x = r - reach * t,
          y = h * (1 - t) + 0.119 * t + 4 * height * t * (1 - t)
        const row = [
          vertex(ring(x, theta - 0.00178, y), 0x98d5e5, 1, 9),
          vertex(ring(x, theta + 0.00178, y), 0xb7e2f4, 1, 9),
          vertex(ring(x + 0.022, theta, y + 0.052), 0xe5ffff, 1, 9),
        ]
        if (prev)
          for (let k = 0; k < 3; k++) {
            const l = (k + 1) % 3
            m.quad(prev[k], prev[l], row[l], row[k])
          }
        prev = row
      }
      const [x, z] = ring(r, theta, h)
      loft(
        bronze,
        [
          [x, z, h - 0.076, 0.111],
          [x, z, h + 0.075, 0.051],
        ],
        5,
      )
      const impact = ring(end, theta, 0)
      const spray = (r, p, y) => vertex(add(impact, point(r, p, y)), 0xc9f2f4, 1, 9)
      const center = spray(0, 0, 0.134)
      for (let j = 0; j < 6; j++) {
        const p = (tau * j) / 6
        m.indices.push(
          center,
          spray(0.181, p, 0.132),
          spray(0.146, p + 0.592, 0.176 + 0.136 * Math.sin(i + j) ** 2),
        )
      }
    }
  }

  function seats(a, b) {
    for (let j = 0; j < 6; j++) {
      const t = a + ((j + 0.084) * (b - a)) / 6,
        u = t + (0.83 * (b - a)) / 6
      for (let k = 0; k < 5; k++) {
        const r = 13.23 + k * 0.093
        strip(t, u, 4, r, 0.498, r + 0.078, 0.498, 0xb77946)
      }
      strip(t, u, 4, 13.712, 0.5, 13.827, 0.842, 0x764728)
      for (let k = 0; k < 3; k++) {
        const r = 13.708 + k * 0.037,
          h = 0.523 + 0.114 * k
        strip(t, u, 4, r, h, r + 0.028, h + 0.088, 0xc08a56)
      }
      for (const p of [t, u])
        carve(
          dark,
          [
            [...ring(13.29, p, 0.444), 0.027],
            [...ring(13.307, p, 0.683), 0.031],
            [...ring(13.742, p, 0.705), 0.029],
          ],
          4,
        )
    }
  }

  function borders(a, b) {
    for (let i = 0; i < 6; i++) {
      const t = a + ((b - a) * (i + 0.5)) / 6
      const [x, z] = ring(25.486, t, 0),
        h = 4.295 + 0.639 * Math.cos(i * 4.67 + a)
      loft(
        0x52473a,
        [
          [x, z, 0.854, 0.152],
          [x, z, h, 0.082],
        ],
        6,
      )
      if (i % 2 === 0) {
        for (let j = 0; j < 3; j++) {
          const r = 1.944 - 0.39 * j,
            y = h - 1.945 + 1.152 * j
          loft(
            [0x335842, 0x3c6952, 0x589070][j],
            [
              [x, z, y, r, 0.87 * r, 0.173],
              [x, z, y + 2.386, 0.094],
            ],
            10,
          )
        }
      } else {
        oval(0x66954b, [x, z, h], 2.428, 2.19, 1.913)
        oval(0x8caf4c, [x - 0.696, z - 0.336, h + 1.068], 1.617, 1.84, 1.624)
        oval(0x739a43, [x + 1.106, z + 0.47, h + 0.526], 1.346, 1.327, 1.375)
      }
    }
    for (let i = 0; i < 48; i++) {
      const t = a + ((b - a) * (i + 0.5)) / 48
      const [x, z] = ring(29.68, t, 0)
      loft(
        i % 3 === 1 ? 0x598837 : 0x729734,
        [
          [x, z, 0.574, 0.663],
          [x, z, 0.971 + 0.134 * Math.sin(3 * i), 0.419],
        ],
        5,
      )
      for (let j = 0; j < 4; j++) {
        const u = t + 0.016 * Math.sin(3 * i + j),
          r = 28.747 - 0.443 * (j % 3),
          y = 0.914 + 0.109 * Math.cos(9 * i + j)
        face(
          [
            ring(r - 0.234, u, 0.749),
            ring(r, u + 0.006, y),
            ring(r + 0.313, u, 0.736),
            ring(r, u - 0.007, y),
          ],
          [0xffc890, 0xf19c88, 0xf6f2bf, 0xc66479][j],
        )
      }
    }
    for (const t of [a + 0.028, b - 0.028]) {
      // Slim inverted-teardrop lamps at each threshold.
      const [x, z] = ring(23.45, t, 0)
      loft(slate, [
        [x, z, 1, 0.146],
        [x, z, 2.627, 0.09],
        [x, z, 3.418, 0.233],
        [x, z, 3.806, 0.117],
      ])
      const [u, v] = ring(23.352, t, 0)
      for (let j = 0; j < 4; j++) {
        const y = 3.171 + j * 0.108
        loft(
          light,
          [
            [u, v, y, 0.168],
            [u, v, y + 0.064, 0.174],
          ],
          6,
        )
      }
    }
  }

  plaza()
  socle()
  const walkEnd = m.indices.length
  pedestal()
  shaft()
  admiral()
  genius()
  eagle()
  reliefs()
  for (const [a, b] of arcs) {
    jets(a, b)
    seats(a, b)
    borders(a, b)
  }
  const batch = m.pack()
  return { ...batch, walkIndex: batch.index.subarray(0, walkEnd) }
}
