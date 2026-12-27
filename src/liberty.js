import { TILE } from './geo.js'

// Fort Wood axis, through the center of the pedestal in tile 4822/6161.
// +z looks southeast. Scale and proportions: NPS, Statue Statistics.
const cx = (-2 + 619 / 4096) * TILE,
  cz = (1 + 1978 / 4096) * TILE
const axis = 0.575,
  c = Math.cos(axis),
  s = Math.sin(axis)
export const monument = { cx, cz, axis, c, s }
const copper = 0x7ac9b1,
  ridge = 0x96d7be,
  shade = 0x589e8e,
  deep = 0x356f68

export function liberty(m) {
  function point(x, y, z, tint = copper, light = 1, kind = 0) {
    return m.vertex(cx + x * c + z * s, y, cz - x * s + z * c, tint, light, kind || 0.25)
  }
  // Successive sections can close on a single tip, or sweep around the body.
  function skin(rows, n, sample) {
    let last
    for (const row of rows) {
      const ring = Array.from({ length: row[3] ? n : 1 }, (_, i) =>
        sample(row, (i * 2 * Math.PI) / n, i),
      )
      if (last)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (last.length === 1) m.indices.push(last[0], ring[i], ring[j])
          else if (ring.length === 1) m.indices.push(last[i], ring[0], last[j])
          else m.quad(last[i], last[j], ring[j], ring[i])
        }
      last = ring
    }
  }
  // [x,y,z, half width, half depth, color].
  function loft(rows, n = 10, color = copper, kind = 0) {
    skin(rows, n, ([x, y, z, w, d = w, tint = color], a) =>
      point(
        x + w * Math.sin(a),
        y,
        z + d * Math.cos(a),
        tint,
        0.91 - 0.17 * Math.sin(a) + 0.08 * Math.cos(a),
        kind,
      ),
    )
  }
  // Square courses on the existing stone cap, with a low verdigris plinth.
  skin(
    [
      [0, 47, 0, 7.8, 0xb6a78e],
      [0, 47.32, 0, 8.25, 0xe0d0b6],
      [0, 47.38, 0, 7.35, 0x937e6c],
      [0, 47.43, 0, 6.4, deep],
      [0, 48.23, 0, 6.4, copper],
      [0, 48.34, 0, 0, ridge],
    ],
    4,
    ([, y, , r, t], a) =>
      point(
        Math.sign(Math.sin(a + Math.PI / 4)) * r,
        y,
        Math.sign(Math.cos(a + Math.PI / 4)) * r,
        t,
        0.9 - 0.12 * Math.sin(a),
      ),
  )

  // Under-tunic. The left sandal breaks through the hem on the forward step.
  loft(
    [
      [1.6, 48.16, 4, 1.38, 1.85],
      [1.6, 48.76, 4, 1.35, 1.86],
      [1.55, 49.3, 3.8, 1.25, 1.47],
      [1.48, 50.3, 2.9, 0],
    ],
    9,
  )
  for (let i = 0; i < 5; i++) {
    const x = 0.77 + i * 0.43
    loft(
      [
        [x, 48.63, 5.35, 0.27, 0.52],
        [x, 49.07 - i * 0.05, 5.26, 0.25, 0.49],
        [x, 49.29 - i * 0.05, 5.05, 0],
      ],
      5,
      ridge,
    )
  }
  // Furrows deepen at the foot; warp the hem independently of the waist.
  skin(
    [
      [0, 48.16, 0, 5.8, 4.9, 0.1],
      [0.3, 49, 0, 5.26, 4.42, 0.08],
      [0.5, 54, 0.1, 4.75, 4.18, 0.18],
      [0.6, 62, 0.4, 3.65, 3.05, 0.26],
    ],
    36,
    ([x, y, z, w, d, twist], a, i) => {
      const k = i % 3 === 1 ? 0.85 : 1 + 0.035 * Math.sin(9 * a)
      return point(
        x + w * k * Math.sin(a + twist),
        y,
        z + d * k * Math.cos(a + twist),
        i % 3 === 1 ? deep : copper,
        0.9 - 0.19 * Math.sin(a),
      )
    },
  )
  // The outer mantle crosses from the right hip to the left shoulder. Lift
  // the lower edges over the knee, and gather the fabric at the neckline.
  skin(
    [
      [0.4, 54, 0.3, 3.6, 3.22, 4, deep],
      [0.4, 54.24, 0.3, 5.25, 4.96, 4, ridge],
      [0.6, 59, 0.3, 5, 4.67, 3.6, copper],
      [0.5, 63, 0.1, 5, 4.47, 3.58, shade],
      [0.3, 65, 0.1, 5.15, 4.44, 3.32, ridge],
      [0.25, 67.7, 0.1, 4.65, 3.66, 3.12, shade],
      [0.17, 68.42, 0.2, 4.87, 3.92, 3.09, ridge],
      [0.15, 70.22, 0.05, 4.32, 3.54, 2.16, copper],
      [0.15, 72.6, 0, 4.39, 3.14, 0.68, copper],
      [0.22, 74.5, 0, 2.16, 2.15, -0.4, ridge],
      [0.2, 74.65, 0, 0, 0, 0, shade],
    ],
    36,
    ([x, y, z, w, d, lift, tint], a, i) => {
      const twist = 0.052 * (y - 62),
        u = Math.sin(a + twist),
        v = Math.cos(a + twist)
      const fold = i % 3 === 1 ? -0.119 : 0.052 * Math.sin(7 * a)
      return point(
        x + w * (1 + fold) * u,
        y + lift * (u - 0.21 * v) + 0.15 * Math.sin(7 * a),
        z + d * (1 + fold) * v,
        tint,
        (0.93 - 0.17 * u + 0.05 * v) * (1 + fold * 2.7),
      )
    },
  )
  // Bare right arm, rising out of a gathered sleeve.
  loft(
    [
      [-3.3, 68.6, 0, 0],
      [-4.42, 74, 0.34, 1.79],
      [-4.99, 77, 0.92, 1.4],
      [-5.14, 79, 1.21, 1.14],
      [-5.24, 81, 1.45, 1.27],
      [-5.34, 84, 1.83, 0.91],
      [-5.44, 85, 2.1, 1.07],
    ],
    12,
  )
  skin(
    [
      [-3.3, 66.7, 0, 0],
      [-4.4, 70.5, 0, 1.78],
      [-4.4, 71, 0, 2.17],
      [-4.4, 71.8, 0, 1.8],
      [-4.5, 72.5, 0.2, 2.23],
      [-4.67, 74.3, 0.42, 1.97],
      [-4.86, 75.9, 0.62, 1.31],
      [-4.86, 75.9, 0.62, 0.89],
    ],
    16,
    ([x, y, z, w], a) => {
      const r = w * (1 + 0.14 * Math.sin(a * 5 + y * 0.58))
      return point(
        x + r * Math.sin(a),
        y - 1.34 * Math.sin(a),
        z + r * 1.3 * Math.cos(a),
        y === 71 || y === 72.5 ? ridge : copper,
        0.86 - 0.16 * Math.sin(a) + 0.19 * Math.sin(a * 5 + y * 0.58),
      )
    },
  )
  const tx = -5.62,
    tz = 2.4
  loft(
    [
      [tx, 82.7, tz, 0],
      [tx, 83.26, tz, 0.64],
      [tx, 87.77, tz, 0.55],
    ],
    8,
    shade,
  )
  loft(
    [
      [-5.35, 83.62, 1.81, 0.88],
      [-5.51, 85, 1.91, 1.2],
      [-5.65, 86.65, 2, 1.17],
      [-5.73, 87.25, 2.3, 0.58],
    ],
    9,
  )
  for (let i = 0; i < 4; i++) {
    const y = 84.6 + 0.64 * i
    loft(
      [
        [tx - 0.15, y - 0.43, 2.78, 0.63, 0.41, shade],
        [tx - 0.15, y, 2.8, 1.13, 0.79],
        [tx - 0.19, y + 0.33, 2.78, 0.81, 0.52],
      ],
      7,
    )
  }
  loft(
    [
      [-4.67, 84.12, 2.04, 0],
      [-4.66, 85.42, 2.78, 0.47],
      [-4.99, 86.21, 3.34, 0.41],
      [-5.34, 86.59, 3.37, 0],
    ],
    7,
    ridge,
  )

  // Torch cup and openwork gallery. The new flame is gilded, not copper.
  loft(
    [
      [tx, 86.99, tz, 0.59],
      [tx, 87.58, tz, 1],
      [tx, 87.85, tz, 0.81],
      [tx, 88.76, tz, 1.28],
      [tx, 89.25, tz, 1.97, 1.97, deep],
      [tx, 89.55, tz, 2, 2, ridge],
      [tx, 89.59, tz, 1.09],
      [tx, 90.5, tz, 1.17],
      [tx, 90.7, tz, 0],
    ],
    14,
    shade,
  )
  const rail = (a, h) => point(tx + 1.81 * Math.sin(a), h, tz + 1.81 * Math.cos(a), deep)
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10,
      b = ((i + 1) * Math.PI) / 10
    m.quad(rail(a, 90.39), rail(b, 90.39), rail(b, 90.54), rail(a, 90.54))
    m.quad(rail(a, 89.53), rail(a + 0.075, 89.53), rail(a + 0.075, 90.4), rail(a, 90.4))
  }
  for (const dir of [-1, 0, 1]) {
    const x = tx + dir * 0.6,
      z = tz + dir * 0.37,
      r = dir ? 0.56 : 0.98
    loft(
      [
        [x, 90.36, z, r * 0.53],
        [x, 91.31, z, r, r, 0xffce49],
        [x + 0.28, 92.08, z, r * 0.57, r * 0.55, 0xffea80],
        [x + 0.79, dir ? 92.68 : 93, z - 0.35, 0, 0, 0xfff7af],
      ],
      8,
      0xe99217,
      9,
    )
  }

  // Left elbow hangs below the tablet; turned palm wraps its lower edge.
  loft(
    [
      [5.74, 63.3, 1, 0],
      [5.38, 63.6, 1, 1.62, 1.8, shade],
      [5.29, 65, 1, 1.9, 2.26],
      [4.85, 67.5, 0.18, 1.61, 2.08],
      [4.53, 68, 0.05, 1.99, 2.42, ridge],
      [3.88, 71, 0, 1.61, 2.44],
      [3.12, 73, 0, 1.21, 1.94],
      [2.94, 73.67, 0, 0],
    ],
    12,
  )
  loft(
    [
      [5.76, 63.92, 0.8, 1.36],
      [6.3, 64.65, 2, 1.48, 1.87],
      [6.64, 66, 3.23, 1.33, 1.84],
      [6.83, 67.29, 4.11, 1.04, 1.38],
      [6.77, 67.67, 4.29, 0],
    ],
    9,
  )
  // NPS tablet dimensions: 4.14 x 7.19 x 0.61 m. Tilt and cant the slab.
  function slab(u, v, d, tint) {
    const x = u * 0.89 + v * 0.456,
      y = v * 0.89 - u * 0.456
    return point(5.85 + x * 0.8 + d * 0.6, 67.47 + y, 4.37 - x * 0.6 + d * 0.8, tint)
  }
  const corners = [
    [-2.07, -3.595],
    [2.07, -3.595],
    [2.07, 3.595],
    [-2.07, 3.595],
  ]
  const panel = (d, tint, k = 1) => corners.map(([u, v]) => slab(u * k, v * k, d, tint))
  const back = panel(-0.305, deep),
    front = panel(0.305, ridge)
  m.quad(...back)
  m.quad(...front)
  m.quad(...panel(0.33, shade, 0.94))
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    m.quad(back[i], front[i], front[j], back[j])
    const a = -1.44 + i * 0.46
    loft(
      [
        [6.64, 66.1 + a, 4.48, 0],
        [6.46, 66.92 + a, 4.59, 0.94, 0.53],
        [6.13, 67.35 + a, 4.93, 0.86, 0.49],
        [5.55, 67.74 + a, 5.2, 0],
      ],
      6,
    )
  }
  loft(
    [
      [6.64, 65.87, 3.96, 0.83],
      [7.35, 67.33, 3.98, 0.72],
      [7.74, 68.14, 3.61, 0.51],
      [7.81, 68.53, 3.37, 0],
    ],
    7,
  )

  // Raised date. Paths run through a 3 by 3 grid, starting at bottom left.
  const letters = {
    J: ['85210'],
    U: ['60128'],
    L: ['602'],
    Y: ['64', '84', '41'],
    I: ['71'],
    V: ['618'],
    M: ['06482'],
    D: ['0675210'],
    C: ['8602'],
    X: ['62', '80'],
  }
  function inscription(word, baseline) {
    for (let i = 0; i < word.length; i++)
      for (const path of letters[word[i]] ?? []) {
        for (let j = 1; j < path.length; j++) {
          const xy = (p) => [
            (i - word.length / 2) * 0.39 + 0.09 + (p % 3) * 0.107,
            baseline + Math.floor(p / 3) * 0.27,
          ]
          const [x, y] = xy(path[j - 1]),
            [u, v] = xy(path[j])
          const r = 0.041 / Math.hypot(x - u, y - v),
            dx = (v - y) * r,
            dy = (x - u) * r
          const line = (x, y, t) => slab(x + t * dx, y + t * dy, 0.369, ridge)
          m.quad(line(x, y, -1), line(x, y, 1), line(u, v, 1), line(u, v, -1))
        }
      }
  }
  inscription('JULY IV', 2.43)
  inscription('MDCCLXXVI', 1.63)

  // Neck and jaw, cheekbones, recessed eyes and brow.
  loft(
    [
      [0.27, 73.5, 0, 1.93],
      [0.27, 75.5, 0, 1.25],
      [0.24, 77.24, 0, 1.35],
    ],
    10,
  )
  loft(
    [
      [0.23, 75.65, 1.53, 0],
      [0.23, 75.83, 1.14, 0.82, 0.88],
      [0.23, 76.64, 0.65, 1.31, 1.45],
      [0.23, 77.64, 0.39, 1.63, 1.74],
      [0.23, 78.21, 0.37, 1.67, 1.61, shade],
      [0.23, 78.57, 0.31, 1.73, 1.87],
      [0.23, 79.81, 0.13, 1.75, 1.86],
      [0.23, 80.86, 0, 0],
    ],
    16,
  )
  loft(
    [
      [0.23, 77.12, 2.09, 0],
      [0.23, 77.29, 2.15, 0.39, 0.55],
      [0.23, 77.52, 2.16, 0.24, 0.53],
      [0.23, 78.59, 2.04, 0.15, 0.16],
    ],
    7,
  )
  loft(
    [
      [0.23, 76.35, 1.96, 0],
      [0.23, 76.56, 1.97, 0.5, 0.23, deep],
      [0.23, 76.67, 1.97, 0.49, 0.2],
      [0.23, 76.83, 2, 0],
    ],
    8,
  )
  for (const side of [-1, 1]) {
    const eye = (x, y, z, tint) => point(0.23 + x * side, y, z, tint)
    m.quad(
      eye(0.27, 78.09, 2.04, deep),
      eye(0.68, 78.24, 2, deep),
      eye(1.1, 78.17, 1.69, deep),
      eye(0.68, 78.01, 1.99, shade),
    )
    m.quad(
      eye(0.13, 78.35, 2.2, shade),
      eye(0.73, 78.54, 2.13, deep),
      eye(1.39, 78.37, 1.52, shade),
      eye(0.77, 78.69, 2.04, ridge),
    )
    // Center part; swept locks curl around the ears.
    for (let i = 0; i < 3; i++) {
      const x = 0.23 + side * (1.49 + 0.16 * i),
        z = 1.32 - 0.75 * i
      loft(
        [
          [x + side * 0.54, 74.36 + i * 0.43, z - 0.95, 0],
          [x + side * 0.37, 76, z - 0.93, 0.45, 0.51],
          [x, 77.42, z - 0.39, 0.56, 0.61],
          [x - side * 0.09, 78.97, z, 0.56, 0.73],
          [0.23 + 0.72 * side, 79.42, z + 0.52, 0.85, 0.56],
          [0.23, 79.96, z + 0.37, 0],
        ],
        6,
        i % 2 ? shade : copper,
      )
    }
  }
  loft(
    [
      [0.26, 74, -1.93, 0],
      [0.26, 75.86, -1.54, 1.47, 1.13],
      [0.26, 78.91, -1, 2.06, 1.54],
      [0.26, 80, -1, 0],
    ],
    10,
    shade,
  )

  // Copper crown, 25 dark windows across the front and seven tapered rays.
  loft(
    [
      [0.23, 79.22, 0, 0],
      [0.23, 79.18, 0, 2.42, 2.3],
      [0.23, 79.54, 0, 2.48, 2.36],
      [0.23, 80.32, 0, 2.53, 2.42],
      [0.23, 80.52, 0, 2.58, 2.48],
      [0.23, 80.95, 0, 1.67, 1.85],
      [0.23, 81, 0, 0],
    ],
    20,
  )
  const polar = (a, r, y, tint) => point(0.23 + r * Math.sin(a), y, r * Math.cos(a), tint)
  for (let i = -12; i <= 12; i++) {
    const a = i * 0.144
    m.quad(
      polar(a - 0.047, 2.52, 79.54, deep),
      polar(a + 0.047, 2.52, 79.54, deep),
      polar(a + 0.057, 2.56, 80.21, 0x214a4a),
      polar(a - 0.057, 2.56, 80.21, 0x214a4a),
    )
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.56
    const tip = polar(a, 4.74 - 0.17 * Math.abs(i), 83.94 - 0.37 * i * i, ridge)
    const l = polar(a - 0.23, 2.23, 80.33, copper),
      r = polar(a + 0.23, 2.23, 80.33, ridge),
      foot = polar(a, 2.58, 79.67, shade)
    m.indices.push(l, r, tip, r, foot, tip, foot, l, tip)
  }
}
