import { parkFixtures } from './park-fixtures.js'
import { geographic, project, rad } from './geo.js'
import { Batch } from './tiles.js'

// OSM via OpenFreeMap: POIs 1796852722 and 27270258351. The octagon and
// square in pedestrian area 78961043 set the alignment, not the street grid.
const obelisk = project(-73.9653951, 40.7796356)
const hamilton = project(-73.9645743, 40.7810329)
const curb = 0xafa79b
const tau = Math.PI * 2
const sides = [-1, 1]

// The 23.2m survey peak in the middle of the staircase is the Needle itself.
export function needleClearing(x, z) {
  return Math.hypot(x - obelisk.x, z - obelisk.z) < 3
}

// Local +z faces the viewer. Build all layers in metres relative to the
// same local pivot; drape the plaza separately with grade().
function frame(m, ground, center, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    base = ground(center.x, center.z)
  function world(x, z) {
    return [center.x + x * c - z * s, center.z + z * c + x * s]
  }
  function grade(x, z) {
    return ground(...world(x, z)) - base
  }
  function vertex([x, h, z], color, light = 1) {
    const [u, v] = world(x, z)
    return m.vertex(u, base + h, v, color, light)
  }
  function quad(color, a, b, d, e, light = 1) {
    m.quad(...[a, b, d, e].map((p) => vertex(p, color, light)))
  }
  function strip(bottom, top) {
    for (let i = 0; i < bottom.length; i++) {
      const j = (i + 1) % bottom.length
      m.quad(bottom[i], bottom[j], top[j], top[i])
    }
  }
  function cap(ring) {
    for (let i = 2; i < ring.length; i++) m.indices.push(ring[0], ring[i - 1], ring[i])
  }
  // [elevation, half-width, half-depth, x, z]. Change centres to bend
  // stockings, waist and neck independently of the folds laid across them.
  function loft(color, profile, n = 10) {
    let prev
    for (const [y, a, b = a, x = 0, z = 0] of profile) {
      const ring = Array.from({ length: n }, (_, i) => {
        const t = (tau * i) / n
        return vertex(
          [x + a * Math.cos(t), y, z + b * Math.sin(t)],
          color,
          0.88 - 0.18 * Math.cos(angle + t),
        )
      })
      if (prev) strip(prev, ring)
      else cap(ring)
      prev = ring
    }
    cap(prev)
  }
  function oval(color, x, h, z, a, b, d, n = 8) {
    loft(
      color,
      [
        [h - b, a * 0.36, d * 0.36, x, z],
        [h - b * 0.35, a * 0.93, d * 0.93, x, z],
        [h + b * 0.38, a, d, x, z],
        [h + b, a * 0.4, d * 0.4, x, z],
      ],
      n,
    )
  }
  function rod(color, [x, y, z], [u, v, w], r, t = r, n = 6) {
    const a = u - x,
      b = v - y,
      d = w - z,
      l = Math.hypot(a, b, d),
      q = Math.hypot(a, d)
    const dx = q ? d / q : 1,
      dz = q ? -a / q : 0
    function end(x, y, z, r) {
      return Array.from({ length: n }, (_, i) => {
        const h = (tau * i) / n,
          k = Math.cos(h),
          j = Math.sin(h)
        return vertex(
          [
            x + r * (k * dx + (j * b * dz) / l),
            y + (r * j * q) / l,
            z + r * (k * dz - (j * b * dx) / l),
          ],
          color,
          0.9 + 0.18 * j - 0.09 * k,
        )
      })
    }
    const bottom = end(x, y, z, r),
      top = end(u, v, w, t)
    strip(bottom, top)
    cap(bottom)
    cap(top)
  }
  function square(color, profile, x = 0, z = 0) {
    let prev
    for (const [y, r, b = r] of profile) {
      const ring = [
        [-r, b],
        [r, b],
        [r, -b],
        [-r, -b],
      ].map(([a, d]) => [x + a, y, z + d])
      if (prev)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          quad(
            color,
            prev[j],
            prev[k],
            ring[k],
            ring[j],
            prev[j][1] === y ? 1.04 : [0.98, 0.8, 0.84, 0.9][j],
          )
        }
      prev = ring
    }
    quad(color, ...prev, 1.05)
  }
  function tri(color, a, b, d, light = 1) {
    m.indices.push(vertex(a, color, light), vertex(b, color, light), vertex(d, color, light))
  }
  return { vertex, quad, tri, grade, loft, oval, rod, square }
}

// Octagonal brick field, diagonal stone dividers and grey apron. Drape each
// radial course on the surveyed knoll; keep the central staircase level.
function plaza({ quad, grade, square }) {
  const step = 0xd8cbb6
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8,
      b = a + tau / 8
    function p(r, u, height = 0.078) {
      const x = r * ((1 - u) * Math.cos(a) + u * Math.cos(b)),
        z = r * ((1 - u) * Math.sin(a) + u * Math.sin(b))
      return [x, grade(x, z) + height, z]
    }
    for (let j = 0; j < 16; j++) {
      const inner = 2.4 + j * 0.75,
        outer = inner + 0.75
      for (let k = 0; k < 12; k++) {
        const u = k / 12,
          v = (k + 1) / 12
        quad(
          j >= 13 ? 0xaaa19a : 0xb5816d,
          p(inner, u),
          p(inner, v),
          p(outer, v),
          p(outer, u),
          0.96 + 0.04 * Math.cos(k * 77 + j * 14 + i),
        )
        if (j === 15) quad(curb, p(outer, u), p(outer, v), p(outer, v, -0.15), p(outer, u, -0.15), 0.73)
      }
      if (j < 13 && i % 2 === 0) {
        function band(r, u) {
          const pt = p(r, 0.5 + u / r)
          pt[1] += 0.013
          return pt
        }
        quad(curb, band(inner, -0.19), band(inner, 0.19), band(outer, 0.19), band(outer, -0.19))
      }
    }
  }
  square(step, [
    [-0.4, 2.75],
    [0.35, 2.75],
    [0.35, 2.39],
    [0.64, 2.39],
    [0.64, 2.03],
    [0.93, 2.03],
  ])
  square(0xb89b82, [
    [0.93, 1.66],
    [1.02, 1.66],
    [2.54, 1.56],
    [2.6, 1.51],
  ])
}

// Mould's rail enclosure: low double pipes between urn-capped corner piers.
function enclosure({ square, rod }) {
  const iron = 0x3f4344
  for (let i = 0; i < 4; i++) {
    const point = (x, y, z = 4.08) => face(i, x, y, z)
    const [x, , z] = point(4.08, 0)
    square(
      curb,
      [
        [-0.25, 0.32],
        [0.18, 0.32],
        [0.22, 0.27],
        [0.67, 0.205],
        [0.74, 0.26],
        [0.81, 0.26],
      ],
      x,
      z,
    )
    square(
      iron,
      [
        [0.81, 0.285],
        [0.89, 0.29],
        [0.99, 0.16],
        [1.06, 0.1],
      ],
      x,
      z,
    )
    for (const u of [-2, 0, 2]) {
      const [px, , pz] = point(u, 0)
      square(
        curb,
        [
          [-0.2, 0.14],
          [0.67, 0.135],
          [0.77, 0.09],
        ],
        px,
        pz,
      )
    }
    for (const y of [0.38, 0.66]) rod(iron, point(-4, y), point(4, y), 0.052, 0.052, 8)
  }
}

// Bronze tablets recline on two sides of the enclosure. Their rule lines
// are decorative, like the weathered relief, not an invented inscription.
function plaques({ quad, rod }) {
  for (const i of [1, 3]) {
    const p = (x, h, depth = 0) => face(i, x, 0.68 + h, 4.31 - h * 0.68 + depth)
    const tablet = (color, x, y, d) => quad(color, p(-x, -y, d), p(x, -y, d), p(x, y, d), p(-x, y, d))
    tablet(0x343632, 0.57, 0.203, 0)
    tablet(0x938168, 0.53, 0.172, 0.009)
    tablet(0x48534c, 0.513, 0.155, 0.017)
    for (let j = -3; j <= 3; j++) {
      const y = 0.036 * j,
        w = j === 3 ? 0.18 : j === -3 ? 0.32 : 0.44
      quad(0xa89a79, p(-w, y, 0.024), p(w, y, 0.024), p(w, y + 0.011, 0.024), p(-w, y + 0.011, 0.024))
    }
    for (const s of sides) {
      rod(0x363b39, p(s * 0.555, -0.202), p(s * 0.555, 0.202), 0.023)
      rod(0x363b39, p(s * 0.44, 0), face(i, s * 0.44, 0.66, 4.08), 0.023)
    }
  }
}

function face(i, x, y, z) {
  if (i === 0) return [x, y, z]
  if (i === 1) return [z, y, -x]
  if (i === 2) return [-x, y, -z]
  return [-z, y, x]
}

// NYC Parks monument 662: 15 ft 5 in overall, on a 7 ft 10 in square.
const granite = 0xc5bfb3,
  marble = 0xdcd8cf,
  shade = 0xaea79d
function pedestal({ square }) {
  square(granite, [
    [-0.3, 1.194],
    [0.16, 1.194],
    [0.25, 0.96],
    [0.38, 0.96],
    [0.44, 0.9],
    [0.65, 0.9],
    [0.67, 0.94],
    [0.71, 0.94],
    [0.81, 0.72],
    [0.99, 0.72],
    [1.05, 0.63],
    [1.1, 0.56],
    [1.83, 0.56],
    [1.93, 0.59],
    [1.97, 0.68],
    [2.02, 0.68],
    [2.05, 0.71],
    [2.12, 0.59],
    [2.21, 0.59],
    [2.27, 0.48],
  ])
  square(marble, [
    [2.27, 0.47],
    [2.39, 0.47],
  ])
}

// Missing corners of the stone expose the four replica Roman bronzes.
function crab({ oval, rod }, i) {
  const bronze = 0x40483f,
    verdigris = 0x586659
  function p(x, y, z) {
    return face(i, (z + x) * Math.SQRT1_2, 2.6 + y, (z - x) * Math.SQRT1_2)
  }
  oval(bronze, ...p(0, 0.135, 1.49), 0.285, 0.16, 0.285)
  for (const s of sides) {
    oval(verdigris, ...p(0.092 * s, 0.185, 1.76), 0.046, 0.045, 0.045, 6)
    for (let j = 0; j < 4; j++) {
      const z = 1.65 - j * 0.085
      const joint = p(s * (0.32 + 0.04 * j), 0.14, z - 0.026 * j)
      rod(bronze, p(s * 0.16, 0.1, z), joint, 0.037, 0.027, 4)
      rod(verdigris, joint, p(s * (0.36 + 0.05 * j), 0.01, z - 0.05 * j), 0.032, 0.014, 4)
    }
    const elbow = p(0.36 * s, 0.1, 1.67),
      palm = p(0.31 * s, 0.27, 1.79)
    rod(bronze, p(0.17 * s, 0.09, 1.53), elbow, 0.085, 0.069)
    rod(bronze, elbow, palm, 0.068, 0.094)
    for (const j of sides) {
      const bend = p(0.215 * s, 0.286 + 0.065 * j, 1.81)
      rod(verdigris, palm, bend, 0.07, j === 1 ? 0.057 : 0.028)
      rod(bronze, bend, p(0.135 * s, 0.29 + 0.027 * j, 1.83), 0.039, 0.012)
    }
  }
}

// Stylized signs, not a transcription. The same small vocabulary is laid
// out in three columns, with a larger cartouche in the central register.
const signs = [
  [
    [1, 5, 3, 7, 6, 7, 9, 5, 6, 3, 3, 3, 1, 5],
    [5, 7, 5, 4],
    [6, 3, 7, 1, 8, 2],
  ], // eye
  [
    [2, 1, 4, 3, 3, 7, 1, 7, 3, 9, 5, 8, 6, 5, 9, 2, 4, 3],
    [5, 3, 5, 1, 7, 1],
  ], // falcon
  [
    [2, 4, 3, 7, 5, 8, 7, 7, 8, 4, 7, 2, 3, 2, 2, 4],
    [5, 4, 5, 6],
  ], // sun
  [
    [1, 2, 9, 2],
    [2, 4, 2, 6, 5, 8, 8, 6, 8, 4, 2, 4],
  ],
  [
    [1, 6, 3, 8, 5, 6, 7, 8, 9, 6],
    [1, 3, 3, 5, 5, 3, 7, 5, 9, 3],
  ],
  [
    [2, 5, 8, 5],
    [5, 1, 5, 5, 3, 8, 5, 9, 7, 8, 5, 5],
  ], // ankh
  [
    [1, 2, 9, 2],
    [2, 4, 2, 8],
    [5, 4, 5, 8],
    [8, 4, 8, 8],
  ],
  [
    [1, 1, 9, 1],
    [3, 3, 7, 3, 8, 5, 8, 8, 6, 9, 4, 9, 2, 8, 2, 5, 3, 3],
    [4, 5, 6, 5],
    [4, 7, 6, 7],
  ],
  [
    [2, 1, 4, 4, 4, 7, 8, 9, 7, 6, 4, 5],
    [7, 1, 7, 4],
    [2, 8, 4, 7],
  ],
  [
    [1, 5, 9, 5],
    [3, 2, 7, 2],
    [3, 8, 7, 8],
  ],
]
function inscriptions({ quad }, i, half) {
  const light = [0.94, 0.82, 0.86, 1][i]
  const dark = 0x75584b,
    lip = 0xd6b69c
  const stone = (x, y, z) => face(i, x * half(y), y, half(y) + z)
  for (const u of [-0.33, 0.33])
    quad(
      dark,
      stone(u, 6, 0.005),
      stone(u + 0.016, 6, 0.005),
      stone(u + 0.016, 21.93, 0.005),
      stone(u, 21.93, 0.005),
      light * 1.17,
    )
  for (let k = -1; k <= 1; k++)
    for (let row = 0; row < 33; row++) {
      const seed = i * 511 + k * 89 + row * 124
      const wear = Math.sin(seed * 4.51) * 0.22 + (row < 5 ? 0.39 : 0) + [0.45, 0, 0.14, 0.54][i]
      if (wear > 0.57) continue
      const glyph = signs[(row * 7 + (k + 1) * 4 + i * 3 + Math.floor(row / 6)) % signs.length]
      const width = k ? 0.046 : 0.058,
        x = k * 0.584,
        y = 3.58 + row * 0.557
      for (const path of glyph)
        for (let j = 2; j < path.length; j += 2) {
          const a = path[j - 2],
            b = path[j - 1],
            u = path[j],
            v = path[j + 1],
            l = Math.hypot(v - b, u - a)
          // A little overlap at turns keeps the stroke unbroken. The pale
          // lower bevel runs back into the stone, behind the shadow line.
          const dx = (u - a) / l,
            dy = (v - b) / l
          function p(end, offset) {
            const along = end ? l + 0.2 : -0.2
            const across = a + dx * along + dy * offset - 5
            const up = b + dy * along - dx * offset
            return stone(x + across * width, y + 0.055 * up, offset > 0.4 ? 0.004 : 0.009)
          }
          const color = wear > 0.26 ? 0x947462 : dark
          quad(
            color,
            p(false, -0.39),
            p(true, -0.39),
            p(true, 0.39),
            p(false, 0.39),
            light * (1 + wear * 0.29),
          )
          if (wear < 0.22) quad(lip, p(false, 0.39), p(true, 0.39), p(true, 0.64), p(false, 0.64), light)
        }
    }
}

// NYC Parks 1129 and Conservancy: 69-foot monolith above pedestal and
// stairs. The survey's false tree gives an independent check of overall height.
function shaft(m, model) {
  const { vertex } = model
  const half = (y) => 1.22 - 0.027 * (y - 2.6),
    granite = 0xb79781
  for (let i = 0; i < 4; i++) {
    crab(model, i)
    let prev
    const rows = [
      [2.6, 0.45],
      [2.8, 0.66],
      [3.21, 0.935],
      [3.51, 0.97],
    ]
    for (let j = 1; j <= 32; j++) rows.push([3.51 + ((21.95 - 3.51) * j) / 32, 0.965])
    for (const [y, edge] of rows) {
      const h = half(y),
        r = edge * h
      const ring = Array.from({ length: 10 }, (_, j) => {
        const x = j === 9 ? h : -r + (2 * r * j) / 8,
          z = j === 9 ? r : h
        return vertex(
          face(i, x, y, z),
          granite,
          [0.96, 0.84, 0.86, 1][i] +
            0.06 * Math.sin(73 * y + j * 19) +
            0.023 * Math.cos(219 * y + j * 23) -
            (y < 3 ? 0.21 : 0),
        )
      })
      if (prev) for (let j = 1; j < ring.length; j++) m.quad(prev[j - 1], prev[j], ring[j], ring[j - 1])
      prev = ring
    }
    const tip = vertex([0.01, 23.63, -0.04], granite, 1.04)
    for (let j = 1; j < prev.length; j++) m.indices.push(prev[j - 1], prev[j], tip)
    inscriptions(model, i, half)
  }
}

// Westerly granite, after Conrads' 1880 figure. References for pose and trim:
// centralparknyc.org/locations/alexander-hamilton and NYC Parks 662.
function relief({ rod, oval, quad, tri }) {
  const recess = 0x857e76
  const letters = [
    // HAMILTON
    [
      [0, 0, 0, 8],
      [0, 4, 5, 4],
      [5, 0, 5, 8],
    ],
    [
      [0, 0, 2.5, 8, 5, 0],
      [1, 3, 4, 3],
    ],
    [[0, 0, 0, 8, 2.5, 2, 5, 8, 5, 0]],
    [
      [1, 0, 4, 0],
      [2.5, 0, 2.5, 8],
      [1, 8, 4, 8],
    ],
    [[0, 8, 0, 0, 5, 0]],
    [
      [0, 8, 5, 8],
      [2.5, 8, 2.5, 0],
    ],
    [[0, 2, 0, 6, 1, 8, 4, 8, 5, 6, 5, 2, 4, 0, 1, 0, 0, 2]],
    [[0, 0, 0, 8, 5, 0, 5, 8]],
  ]
  letters.forEach((letter, k) => {
    for (const path of letter)
      for (let j = 2; j < path.length; j += 2) {
        function point(i) {
          return [(k - 3.5) * 0.091 + (path[i] - 2.5) * 0.012, 1.443 + path[i + 1] * 0.012, 0.564]
        }
        rod(recess, point(j - 2), point(j), 0.006, 0.006, 4)
      }
  })
  // Stacked saber and sheath below the cocked hat, with a recessed arch.
  rod(shade, [-0.67, 0.737, 0.884], [0.44, 0.74, 0.884], 0.014, 0.024)
  rod(granite, [-0.54, 0.775, 0.853], [0.55, 0.791, 0.853], 0.018, 0.032)
  rod(marble, [0.442, 0.704, 0.9], [0.424, 0.829, 0.9], 0.019)
  rod(granite, [0.438, 0.755, 0.898], [0.649, 0.76, 0.898], 0.026, 0.039)
  oval(granite, 0.647, 0.759, 0.899, 0.044, 0.042, 0.039)
  for (let i = -10; i < 10; i++) {
    function brim(k, top) {
      const x = k * 0.023,
        d = 1 - (k / 10) ** 2
      return [x, 0.732 + d * (top ? 0.191 : 0.069), top ? 0.746 : 0.976]
    }
    quad(granite, brim(i, false), brim(i + 1, false), brim(i + 1, true), brim(i, true), 0.95 + i * 0.012)
    rod(marble, brim(i, false), brim(i + 1, false), 0.016, 0.016, 5)
  }
  for (const [x, y, z] of [
    [0.118, 0.847, 0.891],
    [-0.752, 0.547, 0.905],
    [0.752, 0.547, 0.905],
  ]) {
    for (let j = 0; j < 10; j++) {
      const t = (tau * j) / 10
      rod(
        granite,
        [x, y, z],
        [x + 0.049 * Math.cos(t), y + 0.049 * Math.sin(t), z + 0.016],
        0.009,
        0.015,
        5,
      )
    }
    oval(marble, x, y, z + 0.024, 0.022, 0.022, 0.012)
  }
  for (let i = 0; i < 13; i++) {
    const side = Math.floor((i + 1) / 3.5),
      x = (i - [1, 4, 7.5, 11][side]) * 0.24
    function star(k) {
      const a = (tau * k) / 10,
        r = k % 2 ? 0.019 : 0.04
      return face(side, x + r * Math.sin(a), 2.166 + r * Math.cos(a), 0.594)
    }
    for (let j = 0; j < 10; j++)
      tri(granite, star(j), star(j + 1), face(side, x, 2.166, 0.609), j % 2 ? 0.8 : 1.1)
  }
}

function statue(model) {
  const { rod, oval, loft, quad, tri } = model
  relief(model)
  // The left leg steps forward. The post behind it and the tails of the
  // open coat form a dark reveal between the stockinged legs.
  loft(granite, [
    [2.39, 0.139, 0.139, 0.187, -0.095],
    [3.21, 0.135, 0.135, 0.187, -0.095],
    [3.31, 0.09, 0.102, 0.187, -0.104],
  ])
  loft(shade, [
    [2.98, 0.283, 0.082, 0, -0.133],
    [3.24, 0.291, 0.107, 0, -0.126],
    [3.74, 0.212, 0.114, 0, -0.067],
  ])
  for (const s of sides) {
    const x = s * 0.157,
      z = s * 0.093
    oval(granite, x + s * 0.018, 2.439, z + 0.066, 0.076, 0.049, 0.157)
    oval(marble, x, 2.468, z + 0.031, 0.069, 0.061, 0.099)
    loft(marble, [
      [2.47, 0.044, 0.055, x, z],
      [2.57, 0.047, 0.054, x, z - 0.012],
      [2.81, 0.079, 0.084, x, z - 0.014],
      [2.918, 0.068, 0.071, x, z + 0.014],
      [3.01, 0.071, 0.082, x, z + 0.042],
    ])
    loft(marble, [
      [2.943, 0.081, 0.083, x, z + 0.03],
      [2.99, 0.091, 0.106, x, z + 0.039],
      [3.018, 0.082, 0.102, x, z + 0.046],
      [3.087, 0.104, 0.105, x, z + 0.03],
      [3.24, 0.12, 0.129, s * 0.131, z * 0.67],
      [3.46, 0.134, 0.154, s * 0.092, z * 0.34],
      [3.612, 0.104, 0.15, s * 0.092, 0],
    ])
    for (let j = 0; j < 4; j++)
      rod(
        granite,
        [x - s * 0.054, 3.041 + j * 0.071, z + 0.114 - j * s * 0.01],
        [x + s * 0.066, 3.052 + j * 0.056, z + 0.116 - j * s * 0.01],
        0.014,
        0.008,
      )
    rod(granite, [x - 0.058, 2.496, z + 0.083], [x + 0.058, 2.5, z + 0.083], 0.014)
  }
  loft(granite, [
    [3.49, 0.21, 0.16],
    [3.718, 0.183, 0.14],
    [3.94, 0.226, 0.147],
    [4.165, 0.284, 0.159],
    [4.265, 0.219, 0.116],
    [4.335, 0.096, 0.109],
  ])
  loft(marble, [
    [3.578, 0.176, 0.075, 0, 0.093],
    [3.827, 0.155, 0.071, 0, 0.102],
    [4.19, 0.205, 0.081, 0, 0.091],
    [4.252, 0.084, 0.057, 0, 0.089],
  ])
  for (const s of sides) {
    // A pair of lapels flaring into broad panels, not a closed bell skirt.
    const seam = [
      [3.01, 0.245, 0.019, 0.31, -0.037],
      [3.24, 0.23, 0.114, 0.287, -0.019],
      [3.52, 0.163, 0.171, 0.257, -0.012],
      [3.81, 0.106, 0.188, 0.21, 0.004],
      [4.016, 0.096, 0.194, 0.24, 0.01],
      [4.22, 0.081, 0.156, 0.274, 0.027],
      [4.318, 0.086, 0.118, 0.115, 0.074],
    ]
    let last
    for (const [y, a, b, c, d] of seam) {
      const row = [
        [s * a, y, b],
        [(s * (a + c)) / 2, y, (b + d) / 2 + 0.053],
        [s * c, y, d],
        [s * c * 0.79, y, -0.136],
      ]
      if (last) {
        for (let j = 0; j < 3; j++)
          quad(marble, ...[last[j], last[j + 1], row[j + 1], row[j]], 0.99 - 0.1 * j)
        rod(granite, last[0], row[0], 0.012)
      }
      last = row
    }
    quad(marble, [0, 3.694, 0.174], [0, 3.577, 0.189], [s * 0.074, 3.485, 0.21], [s * 0.17, 3.53, 0.192])
    tri(marble, [0, 3.694, 0.174], [s * 0.17, 3.53, 0.192], [s * 0.123, 3.71, 0.16])
    rod(granite, [s * 0.075, 3.611, 0.19], [s * 0.134, 3.629, 0.177], 0.01)
    for (let j = 0; j < 4; j++)
      rod(marble, [s * 0.061, 4.081 + j * 0.042, 0.181], [0, 4.046 + j * 0.042, 0.2], 0.009, 0.022)
  }
  for (let j = 0; j < 6; j++) oval(granite, 0.006, 3.592 + j * 0.081, 0.178, 0.014, 0.014, 0.013, 6)
  for (const [x, h, z] of [
    [-0.191, 3.449, 0.154],
    [-0.159, 3.55, 0.181],
    [-0.131, 3.678, 0.18],
    [-0.112, 4.074, 0.194],
    [-0.102, 4.173, 0.177],
  ])
    oval(marble, x, h, z, 0.021, 0.021, 0.016, 6)
  // Folded sleeve, cuff buttons and thumb tucked into the waistcoat.
  loft(marble, [
    [3.814, 0.068, 0.088, -0.321, 0.098],
    [3.92, 0.095, 0.099, -0.309, 0.026],
    [4.168, 0.094, 0.114, -0.252, 0.007],
    [4.22, 0.066, 0.087, -0.247, 0.011],
  ])
  rod(marble, [-0.322, 3.84, 0.082], [-0.133, 3.903, 0.244], 0.094, 0.064, 10)
  oval(marble, -0.319, 3.845, 0.095, 0.094, 0.095, 0.084)
  rod(granite, [-0.196, 3.879, 0.2], [-0.132, 3.907, 0.25], 0.098, 0.096, 10)
  for (let i = -1; i < 2; i++)
    oval(marble, -0.189 + i * 0.017, 3.9 - i * 0.053, 0.3, 0.014, 0.016, 0.017, 6)
  oval(marble, -0.068, 3.945, 0.239, 0.094, 0.065, 0.036)
  for (let j = 0; j < 4; j++)
    rod(
      marble,
      [-0.1, 3.9 + j * 0.026, 0.264],
      [0.015 + j * 0.006, 3.93 + j * 0.026, 0.249],
      0.017,
      0.013,
    )
  rod(marble, [-0.073, 3.97, 0.243], [0.029, 4.019, 0.219], 0.024, 0.017)
  // Low hand, knuckles and curled pages.
  loft(marble, [
    [3.42, 0.061, 0.061, 0.332, 0.094],
    [3.515, 0.074, 0.078, 0.322, 0.077],
    [3.814, 0.082, 0.098, 0.302, -0.006],
    [3.91, 0.078, 0.092, 0.291, -0.021],
    [4.155, 0.09, 0.111, 0.247, 0],
    [4.219, 0.07, 0.084, 0.236, 0],
  ])
  rod(granite, [0.319, 3.51, 0.076], [0.334, 3.411, 0.108], 0.089, 0.079, 10)
  oval(marble, 0.337, 3.365, 0.136, 0.066, 0.081, 0.074)
  for (let j = 0; j < 4; j++)
    rod(marble, [0.301 + j * 0.023, 3.367, 0.159], [0.313 + j * 0.022, 3.319, 0.189], 0.018, 0.015)
  rod(marble, [0.279, 3.386, 0.082], [0.436, 3.288, 0.307], 0.042, 0.037, 10)
  rod(shade, [0.43, 3.292, 0.305], [0.445, 3.284, 0.318], 0.025, 0.025)
  for (let i = 0; i < 4; i++)
    rod(
      granite,
      [0.101, 4.088, 0.19],
      [0.15 + 0.016 * Math.sin(i * 1.57), 4.088 + 0.022 * Math.cos(i * 1.57), 0.145],
      0.01,
      0.012,
    )
  portrait(model)
}

function portrait({ rod, oval, loft }) {
  loft(granite, [
    [4.224, 0.093, 0.11],
    [4.342, 0.108, 0.115],
    [4.419, 0.091, 0.088],
  ])
  for (let j = 0; j < 3; j++) oval(marble, 0, 4.286 + j * 0.035, 0.009, 0.112, 0.024, 0.121)
  loft(
    marble,
    [
      [4.347, 0.04, 0.052, 0, 0.086],
      [4.376, 0.08, 0.094, 0, 0.045],
      [4.426, 0.103, 0.107, 0, 0.024],
      [4.511, 0.128, 0.134, 0, 0.014],
      [4.596, 0.118, 0.12, 0, 0.014],
      [4.667, 0.074, 0.068, 0, 0.009],
    ],
    16,
  )
  // Deliberately deep-set brows for the view from below the pedestal.
  for (const s of sides) {
    oval(granite, s * 0.117, 4.472, 0.003, 0.024, 0.047, 0.026)
    oval(shade, s * 0.052, 4.52, 0.139, 0.036, 0.014, 0.012)
    oval(marble, s * 0.05, 4.52, 0.147, 0.016, 0.009, 0.009)
    rod(granite, [s * 0.011, 4.541, 0.152], [s * 0.068, 4.547, 0.136], 0.014, 0.019)
    rod(granite, [s * 0.066, 4.546, 0.133], [s * 0.099, 4.525, 0.103], 0.019, 0.009)
    rod(shade, [0, 4.424, 0.142], [s * 0.048, 4.415, 0.133], 0.005, 0.003)
    for (let j = 0; j < 7; j++) {
      const a = j * 0.225
      const root = [s * 0.122 * Math.cos(a), 4.553 + 0.114 * Math.sin(a), 0.065]
      const crest = [s * 0.15 * Math.cos(a), 4.562 + 0.107 * Math.sin(a), -0.037]
      rod(granite, root, crest, 0.024, 0.035)
      rod(granite, crest, [s * 0.109, 4.482 + j * 0.009, -0.113], 0.034, 0.024)
    }
    for (let j = 0; j < 3; j++)
      oval(granite, s * (0.147 - j * 0.007), 4.493 + j * 0.02, 0.001 - j * 0.047, 0.037, 0.043, 0.047)
  }
  loft(
    marble,
    [
      [4.458, 0.016, 0.022, 0, 0.147],
      [4.473, 0.026, 0.028, 0, 0.157],
      [4.548, 0.014, 0.021, 0, 0.138],
    ],
    8,
  )
  oval(marble, 0, 4.412, 0.135, 0.032, 0.008, 0.01)
  oval(granite, 0, 4.544, -0.057, 0.123, 0.128, 0.104)
  oval(granite, 0, 4.438, -0.133, 0.072, 0.057, 0.062)
}

export function needle(ground) {
  const m = new Batch()
  const knoll = frame(m, ground, obelisk, 16 * rad)
  // Face East Drive, approximately parallel to the cross-park axis.
  const lawn = frame(m, ground, hamilton, -61 * rad)
  plaza(knoll)
  pedestal(lawn)
  const end = m.indices.length
  enclosure(knoll)
  // Inferred lamp positions around the octagon, clear of the mapped seats.
  const lamps = [0, 2, 4, 6].map((i) => {
    const t = 16 * rad + ((i + 0.5) * tau) / 8
    const { lon, lat } = geographic(obelisk.x + 13.1 * Math.cos(t), obelisk.z + 13.1 * Math.sin(t))
    return [lon, lat, 0]
  })
  parkFixtures(m, ground, { benches: [], lamps })
  plaques(knoll)
  shaft(m, knoll)
  statue(lawn)
  const batch = m.pack()
  batch.walkIndex = batch.index.subarray(0, end)
  return batch
}
