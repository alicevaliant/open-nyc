import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Low Memorial Library. Overlay the three heights of 36230100 / 36229520 /
// 2711793220, retaining the tiled library. Distances are interpretations;
// placement and path extents © OpenStreetMap contributors (ODbL). Local x
// follows College Walk, d runs down the steps and y starts at the paving.
const sides = [-1, 1],
  grade = -0.68
const cream = 0xf2e7d2,
  stone = 0xd7c9b7,
  warm = 0xc6b6a4,
  shade = 0x958675,
  dark = 0x665a51,
  glass = 0x496175,
  bronze = 0x343334,
  copper = 0x659887,
  gold = 0xcba968,
  brick = 0xa25b47

function frame(m, turn = 0) {
  const a = 29 * rad + turn,
    c = Math.cos(a),
    s = Math.sin(a)
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, y, d]) =>
      m.vertex(3549.49 + x * c - d * s, grade + y, -10501.25 + x * s + d * c, color, light, kind),
    )
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  function box(x, w, back, front, bottom, top, color, soffit = false) {
    const ring = (y) => [
      [x - w / 2, y, back],
      [x - w / 2, y, front],
      [x + w / 2, y, front],
      [x + w / 2, y, back],
    ]
    const lo = ring(bottom),
      hi = ring(top)
    if (soffit) face(lo, color, 0.66)
    face(hi, color, 1.06)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], color, [0.76, 0.96, 0.85, 0.79][i])
    }
  }
  function panel(x, d, w, lo, hi, color, kind = 0) {
    face(
      [
        [x - w / 2, lo, d],
        [x + w / 2, lo, d],
        [x + w / 2, hi, d],
        [x - w / 2, hi, d],
      ],
      color,
      1,
      kind,
    )
  }
  // Revolve each course between two radii, including shifted sections for sculpture.
  function lathe(x, d, n, profile, color, kind = 0) {
    for (let i = 0; i < n; i++) {
      const point = (j, [y, r, , u = 0, v = 0]) => [
        x + u + r * Math.sin((j * Math.PI * 2) / n),
        y,
        d + v + r * Math.cos((j * Math.PI * 2) / n),
      ]
      const light = 0.91 + 0.16 * Math.cos(((i + 0.5) * Math.PI * 2) / n - 0.68)
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        const p = point(i, a),
          q = point(i + 1, a),
          r = point(i + 1, b),
          s = point(i, b)
        face(b[1] ? [p, q, r, s] : [p, q, r], b[2] ?? color, b[0] === a[0] ? 1.07 : light, kind)
      }
    }
  }
  return { face, box, panel, lathe }
}

// The rotated octagon has four thermal windows and four narrower bevels.
function rotunda(m) {
  for (let i = 0; i < 8; i++) {
    const { face, box, panel } = frame(m, (i * Math.PI) / 4)
    const half = i % 2 ? (8 * Math.SQRT2) / 2 : 10,
      d = i % 2 ? 14 * Math.SQRT2 : 18
    for (const [lo, hi, out, col] of [
      [20, 33.9, 0, stone],
      [33.9, 34.2, 0.17, warm],
      [34.2, 34.8, 0.3, shade],
      [34.8, 35.2, 0.6, cream],
      [35.2, 35.83, 0.21, stone],
    ]) {
      const k = 1 + out / 18
      const edge = (y) => [
        [-half * k, y, d * k],
        [half * k, y, d * k],
      ]
      face([...edge(lo), ...edge(hi).reverse()], col, [0.99, 0.87, 0.83, 0.75, 0.78, 0.8, 0.84, 0.95][i])
      face([...edge(hi), [0, hi, 0]], col)
    }
    for (let x = -half + 0.6; x < half; x += 1.2) {
      panel(x, d + 0.33, 0.4, 34.31, 34.78, cream)
      panel(x, d + 0.24, 0.32, 35.8, 36.1, warm)
    }
    if (i % 2) continue
    for (let j = 0; j < 24; j++) {
      const pt = (t, r, v) => [
        r * Math.cos((t * Math.PI) / 24),
        26 + r * Math.sin((t * Math.PI) / 24),
        d + v,
      ]
      face([[0, 26, d + 0.05], pt(j, 6.8, 0.05), pt(j + 1, 6.8, 0.05)], glass)
      for (const [r, w, v, col] of [
        [6.8, 0.16, 0.08, shade],
        [6.96, 0.32, 0.13, cream],
        [7.28, 0.14, 0.1, warm],
      ])
        face([pt(j, r, v), pt(j, r + w, v), pt(j + 1, r + w, v), pt(j + 1, r, v)], col)
    }
    for (let j = -6; j <= 6; j++) panel(j, 18.1, 0.1, 26, 26 + Math.sqrt(46.24 - j * j), warm)
    for (const y of [1.9, 3.8, 5.7])
      panel(0, 18.12, 2 * Math.sqrt(46.24 - y * y), 26 + y, 26 + y + 0.09, warm)
    box(0, 0.56, 17.94, 18.45, 32.62, 33.62, stone)
  }
  // The dome's stepped limestone courses catch a thin line of light.
  const profile = [
    [35.82, 15.64],
    [36.36, 15.64, shade],
  ]
  for (let i = 1; i <= 11; i++) {
    const t = (i * Math.PI) / 24,
      r = 15.64 * Math.cos(t),
      y = 36.36 + 10 * Math.sin(t)
    profile.push([y - 0.09, r, i % 3 ? 0xb2a699 : 0xbbafa3], [y, r - 0.1, cream])
  }
  profile.push([46.36, 0])
  frame(m).lathe(0, 0, 32, profile, stone)
}

function windowBay({ panel }, x, d, lo, hi) {
  panel(x, d + 0.018, 1.78, lo - 0.12, hi + 0.072, warm)
  panel(x, d + 0.036, 1.42, lo, hi, bronze)
  panel(x, d + 0.054, 1.29, lo + 0.1, hi - 0.15, glass)
  panel(x, d + 0.072, 1.22, lo + 0.1, lo + 0.64 * (hi - lo), 0x738999)
  panel(x, d + 0.09, 1.38, lo + 0.56 * (hi - lo), lo + 0.56 * (hi - lo) + 0.075, stone)
  panel(x, d + 0.06, 1.96, lo - 0.27, lo - 0.11, cream)
}

function arms(m) {
  frame(m).box(0, 36.62, -18.31, 18.31, -1.45, 25.48, warm)
  // One arm in each compass direction. The cut-back corners of the cross
  // leave room for the diagonal pedestrian paths to the upper campus.
  for (let i = 0; i < 4; i++) {
    const f = frame(m, (i * Math.PI) / 2),
      { box } = f
    const d = i ? 31 : 31.96
    box(0, 36.6, 18.3, d, -1.5, 25.65, stone)
    box(0, 36.88, 18.44, d + 0.24, -1.42, 4.9, warm)
    box(0, 37, 18.5, d + 0.39, 4.9, 5.3, cream)
    box(0, 37.44, 18.72, d + 0.48, 25.63, 26, cream, true)
    box(0, 36.9, 18.45, d + 0.26, 26, 26.49, warm)
    if (i) {
      box(0, 37, 18.5, d + 0.18, 8.15, 8.56, cream)
      box(0, 36.96, 18.48, d + 0.22, 19.65, 20.18, cream)
      box(0, 36.98, 18.49, d + 0.26, 20.18, 20.38, shade)
      for (let j = -4; j <= 4; j++) {
        windowBay(f, j * 3.54, d, 9.55, 17.42)
        windowBay(f, j * 3.54, d, 21.2, 24.24)
      }
      for (let j = -4.5; j <= 4.5; j++) {
        box(j * 3.54, 1.24, d - 0.06, d + 0.32, 8.56, 19.42, cream)
        box(j * 3.54, 1.59, d - 0.12, d + 0.44, 19.42, 19.65, warm)
      }
    }
    for (const sign of sides) {
      for (const x of [24.3, 28.55]) {
        windowBay(f, x * sign, 18.3, 9.52, 14.61)
        windowBay(f, x * sign, 18.3, 15.82, 18.93)
        windowBay(f, x * sign, 18.3, 21.41, 24.07)
        box(x * sign, 2.49, 18.26, 18.79, 14.72, 15.05, cream, true)
      }
      box(sign * 26.43, 9.65, 18.29, 18.68, 19.65, 19.97, cream, true)
    }
    const corner = frame(m, ((i + 0.5) * Math.PI) / 2)
    corner.box(0, 6.72, 19.65, 28.64, -1.5, 25.58, stone)
    corner.box(0, 7.3, 19.77, 29.04, 25.52, 25.89, cream, true)
    for (const [a, b] of [
      [6, 8],
      [9.5, 14.7],
      [16, 19.5],
      [21.4, 24],
    ])
      windowBay(corner, 0, 28.64, a, b)
  }
}

const landing = 8.9
function column({ face, box, lathe }, x) {
  const d = 34.58
  box(x, 1.58, d - 0.79, d + 0.79, landing, 9.11, warm)
  lathe(
    x,
    d,
    12,
    [
      [9.11, 0.77],
      [9.23, 0.77],
      [9.35, 0.65, stone],
      [9.46, 0.69],
      [9.53, 0.62],
    ],
    cream,
  )
  // Entasis and fluting: alternate a recessed face with a narrow highlight.
  for (let i = 0; i < 40; i++) {
    const point = (j, y, r) => [
      x + r * Math.sin((j * Math.PI) / 20),
      y,
      d + r * Math.cos((j * Math.PI) / 20),
    ]
    const light = (i % 2 ? 0.81 : 0.98) + 0.17 * Math.cos((i * Math.PI) / 20 - 0.5)
    const edge = (y, r) => [point(i, y, r), point(i + 1, y, r)]
    face([...edge(9.53, 0.62), ...edge(12.8, 0.615).reverse()], cream, light)
    face([...edge(12.8, 0.615), ...edge(18.89, 0.523).reverse()], cream, light)
  }
  lathe(
    x,
    d,
    12,
    [
      [18.89, 0.53],
      [18.97, 0.58],
      [19.04, 0.57, warm],
      [19.25, 0.75],
    ],
    cream,
  )
  box(x, 1.61, d - 0.66, d + 0.66, 19.24, 19.54, cream)
  for (const sign of sides) {
    const p = (i, r) => [x + sign * (0.6 + r * Math.cos(i)), 19.27 + r * Math.sin(i), d + 0.7]
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        b = a + Math.PI / 6
      face([p(0, 0), p(a, 0.25), p(b, 0.25)], cream)
      const spiral = (t, r) => [...p(t, r - 0.023 * t).slice(0, 2), d + 0.72]
      face([spiral(a, 0.21), spiral(b, 0.21), spiral(b, 0.165), spiral(a, 0.165)], shade)
    }
  }
}

function portico(f) {
  const { panel, box } = f
  panel(0, 31.98, 27.8, landing, 19.57, 0xb5a796)
  for (const side of sides) {
    for (let j = 1; j <= 4; j++) {
      windowBay(f, side * j * 2.85, 32, 9.66, 12.94)
      windowBay(f, side * j * 2.85, 32, 15.99, 18.55)
    }
    box(side * 14.53, 1.12, 31.84, 35.21, 7.5, 19.54, cream)
    box(side * 14.53, 1.28, 31.78, 35.35, 19.23, 19.59, warm)
    box(side * 1.42, 0.28, 31.92, 32.36, landing, 15.54, stone)
    panel(side * 0.55, 32.29, 0.96, 9.24, 11.5, glass)
    panel(side * 0.55, 32.31, 0.15, 10.17, 10.27, gold)
    panel(side * 0.55, 32.28, 0.63, 12.02, 13.66, 0xffe39e, 9)
    for (let i = 0; i < 5; i++) column(f, side * (i + 0.5) * 2.85)
  }
  box(0, 2.6, 31.91, 32.24, landing, 15.01, bronze)
  box(0, 3.62, 31.83, 32.71, 15.01, 15.32, cream, true)
  box(0, 3.18, 31.84, 32.48, 15.32, 16.34, stone)
  box(0, 3.87, 31.81, 32.66, 16.34, 16.72, cream)
  panel(0, 32.06, 2.9, 16.72, 19.12, glass)
  // Architrave, frieze, dentils, attic and the projecting corona.
  for (const [w, d, lo, hi, col] of [
    [28.4, 35.47, 19.54, 19.87, cream],
    [28.62, 35.59, 19.87, 20.05, warm],
    [28.16, 35.42, 20.05, 21.17, stone],
    [28.78, 35.56, 21.17, 21.38, dark],
    [29.14, 35.91, 21.38, 21.69, cream],
    [27.84, 35.12, 21.69, 24.61, stone],
    [28.42, 35.35, 24.61, 24.89, cream],
  ])
    box(0, w, 31.8, d, lo, hi, col, true)
  for (let i = -28; i <= 28; i++) box(i * 0.49, 0.22, 35.53, 35.8, 21.19, 21.42, warm)
  for (const side of sides) box(13.25 * side, 0.91, 35.07, 35.27, 21.71, 24.61, cream)
}

// Incised Roman capitals on a 4 by 6 grid. The principal frieze and
// dedication below the statue use a deeper cut than the long attic text.
const paths = {
  A: '002640 1232',
  B: '00063645443303 3342413000',
  C: '461605011040',
  D: '00062645412000',
  E: '46060040 0333',
  F: '000646 0333',
  G: '4616050110404323',
  H: '0006 4046 0343',
  I: '1030 2026 1636',
  K: '0006 4602 1340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '103041453616050110',
  P: '00063645443303',
  R: '00063645443303 2340',
  S: '46160504133342413000',
  T: '0646 2620',
  U: '060110304146',
  V: '062046',
  W: '0610233046',
  X: '0046 0640',
  Y: '062346 2320',
  "'": '2614',
  '.': '2223',
}
function lettering({ face }, text, cx, y, d, height, spacing, color) {
  for (let k = 0; k < text.length; k++) {
    if (text[k] === ' ') continue
    const x = cx + (k - (text.length - 1) / 2) * spacing
    const sx = spacing * 0.15,
      sy = height / 6
    for (const path of paths[text[k]].split(' ')) {
      for (let j = 2; j < path.length; j += 2) {
        const a = x + (path[j - 2] - 2) * sx,
          b = y + path[j - 1] * sy
        const dx = (path[j] - path[j - 2]) * sx,
          dy = (path[j + 1] - path[j - 1]) * sy
        const t = ((height > 0.5 ? 0.076 : 0.052) * height) / Math.hypot(dx, dy)
        const point = (f, s) => [a + dx * f - dy * t * s, b + dy * f + dx * t * s, d]
        face([point(-t, -1), point(-t, 1), point(1 + t, 1), point(1 + t, -1)], color)
      }
    }
  }
}
function inscription(f) {
  lettering(f, 'THE.LIBRARY.OF.COLUMBIA.UNIVERSITY', 0, 20.36, 35.45, 0.55, 0.442, 0x40342c)
  lettering(f, 'MDCCLIV', -11.86, 20.42, 35.45, 0.38, 0.31, dark)
  lettering(f, 'MDCCCXCVII', 11.86, 20.42, 35.45, 0.38, 0.31, dark)
  const lines = [
    "KING'S COLLEGE FOUNDED IN THE PROVINCE OF NEW YORK",
    'BY ROYAL CHARTER IN THE REIGN OF GEORGE II',
    'PERPETUATED AS COLUMBIA COLLEGE BY THE PEOPLE OF THE STATE OF NEW YORK',
    'WHEN THEY BECAME FREE AND INDEPENDENT MAINTAINED AND CHERISHED FROM GENERATION TO GENERATION',
    'FOR THE ADVANCEMENT OF THE PUBLIC GOOD AND THE GLORY OF ALMIGHTY GOD',
  ]
  lines.forEach((line, i) =>
    lettering(f, line, 0, 23.99 - i * 0.46, 35.15, i ? 0.31 : 0.37, i ? 0.245 : 0.318, 0xb3a390),
  )
}

function plaza(f) {
  const { face, box, lathe } = f
  // Continuous run on both sides of Alma Mater. Use actual treads, not a
  // ramp: collision indexes the highest triangle under the walker's feet.
  function flight(front, back, width, y, count, rise) {
    const w = width / 2,
      run = (front - back) / count
    for (let i = 0; i < count; i++) {
      const d = front - i * run,
        h = y + (i + 1) * rise
      const edge = (u, v) => [
        [-w, u, v],
        [w, u, v],
      ]
      face([...edge(i ? h - rise : -1.42, d), ...edge(h, d).reverse()], i % 3 ? warm : 0xc9bbaa, 0.88)
      f.panel(0, d + 0.011, width, h - 0.023, h, cream)
      for (let x = -w + (i % 2 ? 1.75 : 3.5); x < w; x += 3.5)
        f.panel(x, d + 0.012, 0.027, h - rise, h - 0.023, shade)
      face([...edge(h, d), ...edge(h, d - run).reverse()], i % 4 ? stone : 0xdfd2c0, 1.06)
      for (const x of [-w, w])
        face(
          [
            [x, -1.42, d],
            [x, h, d],
            [x, h, d - run],
            [x, -1.42, d - run],
          ],
          warm,
          0.83,
        )
    }
  }
  box(0, 84, 91.93, 95.35, -1.42, 0, stone)
  flight(92, 82, 80, 0, 17, 0.15)
  box(0, 80, 62, 82.03, -1.41, 2.55, brick)
  // Nested squares of contrasting pavers, with wide setts on the axes.
  for (let i = 0; i < 6; i++) {
    const w = 19.8 - i * 3.48
    for (const s of sides) {
      const q = 72 + (s * w) / 2
      face(
        [
          [-w / 2, 2.563, q],
          [w / 2, 2.563, q],
          [w / 2 - 0.86, 2.563, q - s * 0.86],
          [-w / 2 + 0.86, 2.563, q - s * 0.86],
        ],
        stone,
      )
      face(
        [
          [(s * w) / 2, 2.563, 72 - w / 2],
          [(s * w) / 2, 2.563, 72 + w / 2],
          [s * (w / 2 - 0.86), 2.563, 72 + w / 2 - 0.86],
          [s * (w / 2 - 0.86), 2.563, 72 - w / 2 + 0.86],
        ],
        stone,
      )
    }
  }
  flight(62, 58, 40, 2.55, 10, 0.16)
  box(0, 40, 52, 58.03, -1.39, 4.15, stone)
  flight(52, 49, 40, 4.15, 7, 0.16)
  box(0, 78, 42.96, 49.03, -1.4, 5.27, brick)
  flight(43, 36.4, 26.2, 5.27, 22, 0.165)
  box(0, 26.2, 31.8, 36.43, -1.42, landing, stone)
  for (const sign of sides) {
    // Copings, bronze candelabra and the terrace's retaining walls.
    const x = sign * 14.17
    box(x, 2.18, 31.76, 42.96, -1.44, 8.71, warm)
    box(x, 2.3, 31.68, 43.07, 8.71, 8.85, shade)
    box(x, 2.43, 31.63, 43.16, 8.85, 9.08, cream, true)
    lathe(
      x,
      41.91,
      10,
      [
        [9.08, 0.49],
        [9.34, 0.48],
        [9.42, 0.36],
        [10.54, 0.24],
        [10.77, 0.44],
        [10.94, 0.19],
        [11.38, 0.17],
        [11.61, 0.53],
        [11.73, 0.54],
        [11.76, 0],
      ],
      copper,
    )
    for (const j of [-1, 0, 1]) {
      const a = 11.75 + (j ? 0 : 0.14)
      lathe(
        x + j * 0.34,
        41.91,
        8,
        [
          [11.72, 0.072],
          [a + 0.14, 0.16],
          [a + 0.26, 0.13],
          [a + 0.35, 0],
        ],
        0xffebbb,
        9,
      )
    }
    box(sign * 27.1, 23.8, 31.55, 43.01, -1.42, 5.18, 0x829547)
    box(sign * 28.6, 20.84, 18.23, 31.59, -1.44, 5.16, 0x869950)
    box(sign * 30, 20, 48.96, 62.05, -1.45, 4.53, warm)
    box(sign * 30, 20, 49.07, 61.96, 4.53, 4.64, 0x84994b)
    box(sign * 20.48, 1, 49, 61.93, 4.54, 4.96, cream)
    box(sign * 30, 20, 61.8, 62.26, 4.51, 4.76, stone)
    // Stone urns, clipped hedges and the paired saucer fountains.
    lathe(
      sign * 20.48,
      61.31,
      10,
      [
        [4.96, 0.43],
        [5.19, 0.47],
        [5.34, 0.21],
        [5.61, 0.57],
        [6.04, 0.69],
        [6.13, 0.76],
        [6.24, 0.75],
        [6.24, 0],
      ],
      stone,
    )
    for (const x of [15, 18, 34]) {
      const a = x === 34 ? 10 : 2
      box(sign * x, a, 63, 81, -1.41, 2.68, warm)
      box(sign * x, a - 0.25, 63.14, 80.86, 2.68, 2.85, 0x919f51)
    }
    const u = sign * 22.65
    lathe(
      u,
      71.7,
      18,
      [
        [2.55, 2.4],
        [2.88, 2.43],
        [2.91, 2.18, cream],
        [2.76, 2.17],
        [2.76, 0.42, 0x74afaf],
        [2.95, 0.44],
        [3.31, 0.27],
        [3.95, 1.7],
        [4.07, 1.74, cream],
        [4.07, 0, 0x74afaf],
      ],
      warm,
    )
    for (const z of [36, 54, 66, 78]) {
      const x = sign * (z === 36 ? 21 : z === 54 ? 30 : 34),
        h = z === 36 ? 5.12 : z === 54 ? 4.59 : 2.82
      lathe(
        x,
        z,
        7,
        [
          [h, 0.23],
          [h + 5, 0.13],
          [h + 6, 0],
        ],
        dark,
      )
      for (let j = 0; j < 3; j++) {
        const v = h + 3.1 + j * 1.13
        lathe(
          x + Math.cos(z + j * 2) * 1.33,
          z + Math.sin(j * 2) * 1.28,
          8,
          [
            [v, 0.14],
            [v + 0.6, 1.64],
            [v + 2, 2.58],
            [v + 4, 2.07],
            [v + 5.56, 0],
          ],
          [0x516c3c, 0x637e44, 0x829d4b][j],
        )
      }
    }
  }
}

// Daniel Chester French's seated Alma Mater: splayed robes, raised arms,
// open book and a long sceptre. Patinated bronze on the granite plinth.
function alma(f) {
  const { box, lathe } = f,
    patina = 0x394947
  box(0, 3.74, 49.83, 54.07, 4.08, 4.73, warm)
  box(0, 3.13, 50.35, 53.44, 4.73, 5.42, cream)
  box(0, 2.6, 50.68, 53.12, 5.42, 6.32, stone)
  lettering(f, 'ALMA MATER', 0, 5.73, 53.15, 0.17, 0.147, bronze)
  box(0, 2.43, 50.8, 53, 6.32, 6.48, patina)
  box(0, 1.58, 51.14, 52.54, 6.48, 6.66, bronze)
  box(0, 1.53, 51.2, 51.49, 6.66, 8.35, patina)
  lathe(
    0,
    51.87,
    10,
    [
      [6.58, 0.7],
      [7.32, 0.55],
      [7.52, 0.35],
      [7.98, 0.46],
      [8.15, 0.35],
      [8.29, 0.14],
      [8.47, 0.22],
      [8.71, 0.2],
      [8.87, 0],
    ],
    patina,
  )
  lathe(
    0,
    51.87,
    10,
    [
      [8.68, 0.18],
      [8.73, 0.26],
      [8.77, 0.24],
      [8.86, 0.18],
      [8.91, 0],
    ],
    bronze,
  )
  for (const s of sides) {
    box(s * 0.71, 0.14, 51.37, 52.47, 6.65, 7.58, patina)
    lathe(
      s * 0.28,
      52.3,
      7,
      [
        [6.61, 0.32],
        [7.38, 0.24],
        [7.43, 0],
      ],
      patina,
    )
    lathe(
      s * 0.51,
      51.88,
      8,
      [
        [7.32, 0.22],
        [7.87, 0.28],
        [8.13, 0.17, null, s * 0.12],
        [8.36, 0.1, null, s * 0.32],
        [8.52, 0.09, null, s * 0.57],
        [8.65, 0, null, s * 0.61],
      ],
      patina,
    )
    box(s * 0.21, 0.4, 52.04, 52.65, 7.42, 7.51, 0x7a846e)
  }
  lathe(
    -1,
    51.9,
    7,
    [
      [7.25, 0.05],
      [9.04, 0.04],
      [9.14, 0.09, gold],
      [9.3, 0],
    ],
    bronze,
  )
}

export function low() {
  const m = new Batch(),
    f = frame(m)
  arms(m)
  rotunda(m)
  portico(f)
  inscription(f)
  plaza(f)
  alma(f)
  return m.pack()
}
