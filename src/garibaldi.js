import { rad } from './geo.js'
import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

// Washington Square, east plaza. Local +z faces the stage. NYC Parks 571:
// 20′8″ overall on a 10′ square base; intermediate proportions are estimates.
const x = 596.52,
  z = -1852.018,
  grade = -0.845
const c = Math.cos(32.56 * rad),
  s = Math.sin(32.56 * rad)
const bronze = 0x49534d,
  dark = 0x303934,
  high = 0x747c69

function pedestal(m, vertex) {
  const stone = 0xccc4b8,
    lip = 0xe4dbce,
    shade = 0x938b80
  // Height, half-width and finish of successive courses, including the
  // rock-faced block below the cove and the slightly battered shaft.
  const profile = [
    [0, 1.525],
    [0.16, 1.525, shade],
    [0.18, 1.5, lip],
    [0.18, 1.27, stone],
    [0.35, 1.27, shade],
    [0.37, 1.25, lip],
    [0.37, 1, stone],
    [0.43, 1.04, shade],
    [0.75, 1.04, 0xb3afa6],
    [0.82, 0.96, stone],
    [0.82, 0.83, lip],
    [1.1, 0.83, stone],
    [1.15, 0.74, lip],
    [1.23, 0.74, stone],
    [1.3, 0.61, lip],
    [1.38, 0.56, stone],
    [1.5, 0.54, lip],
    [1.52, 0.52, shade],
    [3.02, 0.46, stone],
    [3.04, 0.47, shade],
    [3.16, 0.47, stone],
    [3.19, 0.49, lip],
    [3.27, 0.51, shade],
    [3.37, 0.6, stone],
    [3.45, 0.6, lip],
    [3.56, 0.41, stone],
    [3.63, 0.41, lip],
    [3.63, 0.39, shade],
    [3.72, 0.39, dark],
  ]
  let prev
  for (const [h, r, color] of profile) {
    const corners = [
      [-r, -r],
      [r, -r],
      [r, r],
      [-r, r],
    ].map(([u, v]) => [u, h, v])
    if (prev)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        const light = h === prev[i][1] ? 1.1 : [0.84, 0.73, 1, 0.91][i]
        m.quad(...[prev[i], prev[j], corners[j], corners[i]].map((p) => vertex(...p, color, light)))
      }
    // A concealed horizontal cap keeps a stride from slipping through
    // the thin reveal into the hollow centre of the pedestal.
    if (h === 1.5) m.quad(...corners.map((p) => vertex(...p, stone, 1)))
    prev = corners
  }
  m.quad(...prev.map((p) => vertex(...p, bronze)))

  // Chisel facets stand proud of the lower rusticated granite course.
  for (const [a, b] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    function chip(u, h, depth, light) {
      return vertex(a * u - b * depth, h, b * u + a * depth, stone, light)
    }
    for (let i = 0; i < 16; i++) {
      const u = (i - 8) * 0.125,
        rise = 0.032 * Math.sin(17 * i),
        r = 1.065 + 0.013 * Math.cos(i * 5)
      const rim = [
        chip(u, 0.438, 1.04, 0.64),
        chip(u + 0.125, 0.438, 1.04, 0.65),
        chip(u + 0.125, 0.738, 1.04, 1),
        chip(u, 0.738, 1.04, 0.91),
      ]
      for (let j = 0; j < 4; j++)
        m.indices.push(
          rim[j],
          rim[(j + 1) % 4],
          chip(u + 0.05, 0.56 + rise, r, [0.59, 0.71, 1.13, 0.87][j]),
        )
    }
  }

  // Match shop-kit lettering to the sloped stone. Offset the shadow of
  // the raised capitals separately from the recessed date panel.
  const front = storefront(m, x, z, -s, c),
    rear = storefront(m, x, z, s, -c)
  const y = grade + 0.68,
    slope = 0.04,
    d = 0.52 + (1.52 + y) * slope + 0.004
  front.word('GARIBALDI', -0.008, y + 2.48, d, 0.91, 0.133, 0x675e56, 0, 0, slope)
  front.word('GARIBALDI', 0, y + 2.497, d + 0.009, 0.91, 0.133, lip, 0, 0, slope)
  front.stroke(-0.32, y + 2.24, 0.32, y + 2.24, d, 0.108, shade, 0, slope)
  front.word('1807 - 1882', 0, y + 2.205, d + 0.007, 0.61, 0.07, lip, 0, 0, slope)
  const lines = [
    'IL II GIUGNO',
    'MDCCCLXXXVIII',
    'GLI ITALIANI',
    'DEGLI STATI UNITI',
    "D' AMERICA",
    'ERESSERO',
  ]
  lines.forEach((line, i) =>
    rear.word(line, 0, y + 2.59 - i * 0.122, d, line.length * 0.048, 0.062, 0x756b63, 0, 0, slope),
  )
}

export function garibaldi() {
  const m = new Batch()
  function vertex(u, h, v, color, light = 1) {
    return m.vertex(x + c * u - s * v, grade + h, z + s * u + c * v, color, light)
  }
  pedestal(m, vertex)

  // Bronze sections: centre, width radius, depth radius. The crossing
  // arm uses vertical sections instead of the usual horizontal rings.
  function cast(color, rows, across = false) {
    let prev
    for (const row of rows) {
      const [u, h, v, r, d = r] = row
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5,
          offset = r * Math.cos(a)
        return vertex(
          u + (across ? 0 : offset),
          h + (across ? offset : 0),
          v + d * Math.sin(a),
          color,
          0.91 + 0.24 * Math.cos(a - 0.75),
        )
      })
      if (prev)
        for (let i = 0; i < 10; i++) {
          const j = (i + 1) % 10
          m.quad(prev[i], prev[j], ring[j], ring[i])
        }
      if (!prev || row === rows.at(-1))
        for (let i = 1; i < 9; i++) m.indices.push(ring[0], ring[i], ring[i + 1])
      prev = ring
    }
  }
  // Advanced left boot, planted right leg.
  for (const k of [-1, 1]) {
    const u = 0.245 * k,
      v = 0.22 * k - 0.065
    cast(dark, [
      [u, 3.715, v + 0.09, 0.107, 0.21],
      [u, 3.78, v + 0.1, 0.119, 0.23],
      [u, 3.825, v + 0.075, 0.103, 0.199],
      [u, 3.91, v, 0.088, 0.1],
    ])
    cast(bronze, [
      [u, 3.84, v, 0.109, 0.13],
      [u, 3.88, v, 0.119, 0.14],
      [u, 3.96, v, 0.098, 0.112],
      [k * 0.207, 4.21, v * 0.83, 0.128, 0.139],
      [k * 0.19, 4.43, v * 0.7 + 0.062, 0.126, 0.152],
      [k * 0.166, 4.65, v * 0.46, 0.16, 0.18],
      [k * 0.137, 4.98, 0, 0.154, 0.173],
    ])
  }
  // Bloused tunic, low hem and gathered folds from the right hip.
  cast(bronze, [
    [0.07, 4.58, 0.048, 0.283, 0.248],
    [0.022, 4.68, 0.026, 0.348, 0.273],
    [-0.04, 4.94, 0, 0.29, 0.214],
    [-0.04, 5.12, 0, 0.239, 0.18],
    [-0.045, 5.26, 0, 0.28, 0.209],
    [-0.045, 5.56, 0, 0.343, 0.205],
    [-0.067, 5.73, 0, 0.321, 0.163],
    [-0.046, 5.8, 0, 0.164, 0.12],
  ])
  for (let i = -2; i <= 2; i++) {
    cast(i % 2 ? dark : bronze, [
      [0.064 + i * 0.105, 4.595 + Math.max(0, -i) * 0.07, 0.266 - 0.023 * i * i, 0.024, 0.034],
      [i * 0.082 - 0.044, 4.85, 0.23 - 0.017 * i * i, 0.043, 0.054],
      [-0.158 + i * 0.027, 5.16, 0.145, 0.015, 0.035],
    ])
  }
  cast(dark, [
    [-0.04, 5.08, 0, 0.256, 0.197],
    [-0.04, 5.157, 0, 0.264, 0.2],
  ])
  // Left sleeve runs down to the scabbard. Right forearm crosses the chest.
  cast(bronze, [
    [0.401, 4.765, 0.085, 0.071],
    [0.395, 4.84, 0.076, 0.09],
    [0.363, 5.17, -0.017, 0.104],
    [0.318, 5.26, -0.03, 0.121],
    [0.269, 5.583, 0, 0.122],
    [0.243, 5.69, 0, 0.067],
  ])
  cast(bronze, [
    [-0.377, 5.735, 0, 0.054],
    [-0.367, 5.653, 0.008, 0.14],
    [-0.391, 5.49, 0.12, 0.134],
    [-0.318, 5.318, 0.217, 0.12],
    [-0.29, 5.26, 0.247, 0.081],
  ])
  cast(
    bronze,
    [
      [-0.372, 5.361, 0.207, 0.077],
      [-0.274, 5.32, 0.256, 0.14],
      [-0.09, 5.237, 0.339, 0.129],
      [0.084, 5.19, 0.384, 0.096],
      [0.135, 5.17, 0.398, 0.102],
    ],
    true,
  )
  cast(
    high,
    [
      [0.089, 5.19, 0.385, 0.099],
      [0.114, 5.182, 0.39, 0.105],
    ],
    true,
  )
  // Scabbard, exposed blade, knuckle bow, grip and pommel.
  cast(dark, [
    [0.661, 3.795, -0.49, 0.026],
    [0.653, 3.87, -0.45, 0.038],
    [0.427, 4.739, 0.144, 0.052],
    [0.414, 4.79, 0.171, 0.061],
  ])
  cast(high, [
    [0.414, 4.776, 0.16, 0.044, 0.066],
    [0.26, 5.038, 0.34, 0.033, 0.051],
  ])
  cast(dark, [
    [0.261, 5.026, 0.343, 0.071, 0.115],
    [0.245, 5.057, 0.358, 0.076, 0.122],
    [0.224, 5.082, 0.373, 0.037],
    [0.145, 5.255, 0.469, 0.035],
    [0.127, 5.275, 0.481, 0.058],
    [0.119, 5.305, 0.493, 0.026],
  ])
  cast(high, [
    [0.29, 5.035, 0.413, 0.02],
    [0.303, 5.117, 0.455, 0.02],
    [0.243, 5.219, 0.509, 0.022],
    [0.126, 5.277, 0.49, 0.018],
  ])
  cast(bronze, [
    [0.426, 4.564, 0.096, 0.051],
    [0.438, 4.665, 0.112, 0.087],
    [0.401, 4.772, 0.099, 0.077],
  ])
  cast(bronze, [
    [0.219, 5.071, 0.382, 0.066],
    [0.187, 5.159, 0.409, 0.114, 0.093],
    [0.161, 5.223, 0.429, 0.071],
  ])
  // Kerchief draped over the shoulders and tied at the throat.
  cast(dark, [
    [-0.042, 5.71, 0, 0.324, 0.186],
    [-0.036, 5.776, 0, 0.277, 0.176],
    [-0.024, 5.818, 0, 0.161, 0.146],
  ])
  for (const k of [-1, 1]) {
    cast(bronze, [
      [k * 0.165, 5.597, 0.168, 0.041],
      [k * 0.094, 5.69, 0.196, 0.085, 0.043],
      [0, 5.757, 0.181, 0.054],
    ])
    cast(high, [
      [k * 0.13, 5.657, 0.225, 0.012],
      [k * 0.035, 5.724, 0.236, 0.014],
    ])
  }
  // The face turns toward his right, away from the sword.
  cast(dark, [
    [-0.03, 5.752, -0.016, 0.145],
    [-0.005, 5.857, -0.051, 0.177, 0.176],
    [0, 6.062, -0.035, 0.155, 0.159],
  ])
  cast(bronze, [
    [-0.078, 5.855, 0.071, 0.093],
    [-0.056, 5.966, 0.04, 0.148, 0.154],
    [-0.045, 6.094, 0.029, 0.157, 0.166],
    [-0.029, 6.196, 0.011, 0.119],
  ])
  for (let i = -2; i <= 2; i++) {
    const u = -0.096 + i * 0.05,
      v = 0.178 + i * 0.021 - 0.009 * i * i
    cast(dark, [
      [u, 5.828 + 0.016 * i * i, v, 0.02],
      [u, 5.893 + 0.012 * i * i, v, 0.047],
      [u, 5.96, v - 0.021, 0.035],
    ])
  }
  for (const k of [-1, 1]) {
    cast(dark, [
      [-0.106 + 0.058 * k, 6.02, 0.169 + 0.023 * k, 0.048, 0.028],
      [-0.111 + 0.058 * k, 6.049, 0.17 + 0.023 * k, 0.047, 0.033],
    ])
    cast(high, [
      [-0.112 + 0.058 * k, 6.05, 0.17 + 0.023 * k, 0.051, 0.035],
      [-0.11 + 0.058 * k, 6.067, 0.16 + 0.023 * k, 0.039, 0.032],
    ])
  }
  cast(high, [
    [-0.127, 5.971, 0.219, 0.034, 0.041],
    [-0.098, 6.062, 0.164, 0.019, 0.033],
  ])
  cast(bronze, [
    [-0.033, 6.125, 0.011, 0.161, 0.177],
    [-0.03, 6.146, 0.009, 0.179, 0.19],
    [-0.021, 6.237, 0, 0.17, 0.18],
    [-0.015, 6.273, 0, 0.153, 0.166],
    [0, 6.3, 0, 0.063, 0.077],
  ])
  return m.pack()
}
