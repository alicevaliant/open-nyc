import { Batch } from './tiles.js'
import { parkPoint } from './relief.js'

// Pope's Roosevelt Memorial, viewed from Central Park West. Overlay only:
// tile 14/4825/6155 retains the complete museum (36069630). In park coordinates
// the door sits on u=-23.5; the four projecting piers reach -21.4..-20.7.
// Plan © OpenStreetMap contributors (ODbL); elevations interpreted to fit
// the tile's single 46m roof rather than survey heights.
const sides = [-1, 1]
const stone = 0xe1cebf,
  cream = 0xf6e5d4,
  pink = 0xd3b8a6,
  shadow = 0x9d8476,
  dark = 0x604c43
const bronze = 0x433d37,
  iron = 0x292c30,
  glass = 0x465864,
  brass = 0xc8a473,
  glow = 0xffdd95
const grade = -0.68,
  landing = 3.2

// x runs uptown along the lintel, y up from the paving, d toward the park.
function frame(batch) {
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, y, d]) => {
      const p = parkPoint(d, 1616 + x)
      return batch.vertex(p.x, grade + y, p.z, color, light, kind)
    })
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  function box(x, w, back, front, lo, hi, color, kind = 0) {
    const corners = (y) => [
      [x - w / 2, y, back],
      [x - w / 2, y, front],
      [x + w / 2, y, front],
      [x + w / 2, y, back],
    ]
    const a = corners(lo),
      b = corners(hi)
    face(a, color, 0.64, kind)
    face(b, color, 1.06, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, [0.86, 0.98, 0.74, 0.7][i], kind)
    }
  }
  function panel(x, w, d, a, b, color, kind = 0) {
    face(
      [
        [x - w / 2, a, d],
        [x + w / 2, a, d],
        [x + w / 2, b, d],
        [x - w / 2, b, d],
      ],
      color,
      1,
      kind,
    )
  }
  // Revolved profiles, with a slight taper on shafts and separate lit facets.
  function turn(x, d, profile, n = 12) {
    for (let i = 0; i < n; i++) {
      const angle = (j) => (j * Math.PI * 2) / n
      const p = (j, [y, r]) => [x + r * Math.sin(angle(j)), y, d + r * Math.cos(angle(j))]
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        face(
          b[1] ? [p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)] : [p(i, a), p(i + 1, a), p(i, b)],
          b[2],
          a[0] === b[0] ? 1.03 : 0.84 + 0.2 * Math.cos(angle(i) + 1),
        )
      }
    }
  }
  function arch(x, y, profile, n = 24, full = false) {
    const p = (i, [r, d]) => {
      const t = (i * Math.PI * (full ? 2 : 1)) / n
      return [x + r * Math.cos(t), y + r * Math.sin(t), d]
    }
    for (let i = 0; i < n; i++)
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        face(
          a[0] ? [p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)] : [p(i, a), p(i, b), p(i + 1, b)],
          b[2],
          i % 2 ? 0.97 : 1,
        )
      }
  }
  return { face, box, panel, turn, arch }
}

function terrace({ box, face, panel, turn }) {
  box(0, 106, -37.5, -7.7, -1.45, 0, 0xbeb2a6)
  box(0, 58, -32, -19.2, 0, landing, stone)
  for (let i = 0; i < 20; i++) {
    const d = -12 - i * 0.36,
      y = i * 0.16
    panel(0, 58, d, y, y + 0.11, i % 2 ? pink : shadow)
    panel(0, 58, d, y + 0.11, y + 0.16, cream)
    face(
      [
        [-29, y + 0.16, d],
        [29, y + 0.16, d],
        [29, y + 0.16, d - 0.36],
        [-29, y + 0.16, d - 0.36],
      ],
      stone,
      1.05,
    )
  }
  for (const s of sides) {
    box(s * 31, 4, -37.4, -11, 0, 4.15, pink)
    box(s * 31, 4.3, -36.8, -10.85, 4.15, 4.48, cream)
    box(s * 31, 3.6, -11.2, -10.91, 0.55, 3.85, stone)
    for (const offset of [3.5, 12, 21, 28.9]) {
      const x = s * offset
      for (let i = 0; i <= 20; i += 5) {
        const d = -12.14 - i * 0.36
        box(x, 0.072, d - 0.04, d + 0.04, 0.16 * i, 0.16 * i + 1.16, iron)
      }
      const edge = (i, a, h) => [x + a, 1.14 + i * 0.16 + h, -12.14 - i * 0.36]
      for (const a of [-0.05, 0.05])
        face([edge(0, a, -0.05), edge(20, a, -0.05), edge(20, a, 0.05), edge(0, a, 0.05)], iron)
      for (const h of [-0.05, 0.05])
        face([edge(0, -0.05, h), edge(20, -0.05, h), edge(20, 0.05, h), edge(0, 0.05, h)], bronze)
    }
    for (const x of [s * 16.7, s * 25.3]) {
      const d = -10.2
      turn(
        x,
        d,
        [
          [0, 0.34],
          [0.22, 0.34, iron],
          [0.36, 0.22, bronze],
          [0.92, 0.19, iron],
          [1.1, 0.105, bronze],
          [4.25, 0.09, iron],
          [4.53, 0.35, bronze],
          [4.6, 0.35, iron],
        ],
        8,
      )
      box(x, 0.44, d - 0.22, d + 0.22, 4.6, 5.45, glow, 9)
      for (const a of sides)
        for (const b of sides)
          box(x + 0.22 * a, 0.045, d + 0.22 * b - 0.022, d + 0.22 * b + 0.022, 4.6, 5.45, iron)
      turn(
        x,
        d,
        [
          [5.45, 0.4],
          [5.68, 0.12, iron],
          [5.91, 0, bronze],
        ],
        8,
      )
    }
  }
}

// Monoline capitals cut into the frieze, on the same 4 x 6 grid as Washington Square.
function inscription({ face }, text, y, d, scale, color) {
  const letters = {
    A: '002640 1232',
    C: '4536160501103041',
    D: '00063645413000',
    E: '46060040 0333',
    F: '000646 0333',
    H: '0006 4046 0343',
    I: '0040 2026 0646',
    L: '060040',
    M: '0006234640',
    N: '00064046',
    O: '103041453616050110',
    R: '00063645433303 2340',
    S: '0110304143130405163645',
    T: '0646 2620',
    U: '060110304146',
    V: '062046',
    Y: '062346 2320',
  }
  for (let k = 0; k < text.length; k++) {
    if (text[k] === ' ') continue
    for (const path of letters[text[k]].split(' '))
      for (let i = 2; i < path.length; i += 2) {
        const dx = path[i] - path[i - 2],
          dy = path[i + 1] - path[i - 1],
          w = 0.38 / Math.hypot(dx, dy)
        const p = (t, a) => [
          (6 * (k - text.length / 2) + 1 + Number(path[i - 2]) + dx * t - dy * w * a) * scale,
          y + (Number(path[i - 1]) + dy * t + dx * w * a) * scale,
          d,
        ]
        face([p(0, -1), p(1, -1), p(1, 1), p(0, 1)], color)
      }
  }
}

function vestibule(m) {
  const { face, box, panel, arch } = m
  // Fill the spandrels to a straight lintel above the semicircular opening.
  const p = (i) => [5.5 * Math.cos((i * Math.PI) / 24), 17 + 5.5 * Math.sin((i * Math.PI) / 24), -22.2]
  for (let i = 0; i < 24; i++) {
    const a = p(i),
      b = p(i + 1)
    face([a, [a[0], 24, -22.2], [b[0], 24, -22.2], b], stone)
  }
  arch(0, 17, [
    [0, -23.2],
    [5.5, -23.2, glass],
    [5.5, -22.2, shadow],
    [5.48, -22.05, cream],
    [5.65, -22.05, cream],
    [5.72, -22.12, pink],
    [6.02, -22.12, stone],
    [6.08, -21.98, cream],
    [6.22, -21.98, cream],
    [6.22, -22.2, pink],
  ])
  arch(0, 17, [
    [1.52, -23.09],
    [1.69, -23.09, brass],
  ])
  for (let i = 1; i < 12; i++) {
    const t = (i * Math.PI) / 12
    const ray = (r, w) => [
      r * Math.cos(t) - w * Math.sin(t),
      17 + r * Math.sin(t) + w * Math.cos(t),
      -23.13,
    ]
    face([ray(0, -0.05), ray(5.49, -0.05), ray(5.49, 0.05), ray(0, 0.05)], bronze)
  }
  box(0, 1, -22.22, -21.71, 22.35, 23.56, cream)
  panel(0, 11, -23.21, landing, 17, dark)
  for (const s of sides) {
    box(s * 5.7, 0.4, -23.27, -22.14, landing, 17, pink)
    box(s * 5.77, 0.75, -23.29, -21.77, 16.68, 17, cream)
    box(s * 5.64, 0.25, -22.2, -22, landing, 16.68, cream)
  }
  // Bronze screen: tall paired doors under a gridded clerestory.
  for (const i of [-1, 0, 1]) {
    const x = 3.22 * i
    box(x, 3.12, -23.4, -23.01, landing, 3.96, brass)
    box(x, 3.1, -23.26, -23.03, 3.96, 9.5, bronze)
    for (const s of sides) {
      const u = x + s * 0.73
      panel(u, 1.27, -22.97, 3.55, 6.43, glass)
      panel(u, 1.25, -22.97, 6.68, 9.11, i ? 0x927859 : glow, i ? 0 : 9)
      panel(u, 1.24, -22.96, 3.3, 3.49, brass)
      box(x + s * 0.19, 0.07, -23.05, -22.81, 4.08, 4.91, brass)
      for (let j = 0; j < 3; j++) panel(u, 1.25, -22.92, 7.2 + j * 0.64, 7.27 + j * 0.64, bronze)
    }
    box(x, 3.2, -23.12, -22.68, 9.42, 9.75, shadow)
  }
  for (let i = -4; i <= 4; i++) {
    panel(i * 1.1, 1, -23.14, 10.1, 16.64, glass)
    if (i % 2 === 0) panel(i * 1.1, 0.93, -23.09, 10.13, 11.63, glow, 9)
  }
  for (let i = 0; i <= 4; i++) box(0, 10.98, -23.19, -22.97, 10 + i * 1.68, 10.13 + i * 1.68, bronze)
  for (const s of sides)
    for (const x of [1.65, 4.95]) box(s * x, 0.31, -23.25, -22.76, landing, 16.98, shadow)
  box(0, 10.68, -23.15, -22.49, 8.18, 9.36, bronze)
  inscription(m, 'AMERICAN MUSEUM OF NATURAL HISTORY', 8.52, -22.43, 0.047, 0xffda93)
}

function column({ box, turn, arch }, x) {
  const d = -20.35
  // Each tile pier is slightly asymmetric; jacket its full height so no
  // procedural windows poke through the entablature or the statuary.
  box(x, 4.84, -23.7, -20.52, landing, 36.65, pink)
  box(x, 4.99, -22.6, -20.22, 35.87, 36.58, cream)
  // Keep a solid ledge below the walker’s overhead cutoff.
  box(x, 4.24, -22.93, -18.56, landing, 4.13, pink)
  box(x, 4, -22.8, -18.68, 4.13, 5.65, stone)
  box(x, 4.19, -22.65, -18.52, 5.65, 5.97, cream)
  box(x, 3.36, -22.47, -18.65, 5.97, 6.24, pink)
  turn(
    x,
    d,
    [
      [6.24, 1.56],
      [6.48, 1.56, cream],
      [6.62, 1.27, shadow],
      [6.82, 1.37, stone],
      [6.97, 1.23, cream],
      [23.7, 1.05, stone],
      [23.85, 1.18, cream],
      [24.05, 1.12, pink],
      [24.4, 1.43, cream],
    ],
    20,
  )
  box(x, 3.16, -21.89, -18.94, 24.4, 24.96, stone)
  for (const s of sides) {
    arch(
      x + s * 1.24,
      24.34,
      [
        [0, -18.8],
        [0.15, -18.8, cream],
        [0.18, -18.84, shadow],
        [0.29, -18.84, pink],
        [0.34, -18.81, cream],
        [0.47, -18.81, cream],
        [0.47, -19.28, pink],
      ],
      12,
      true,
    )
  }
  box(x, 3.66, -22.12, -18.58, 24.96, 25.36, cream)
  box(x, 3.48, -21.97, -18.72, 25.36, 27.49, stone)
  box(x, 4.14, -22.67, -18.42, 27.49, 27.95, pink)
  box(x, 4.4, -22.53, -18.22, 27.95, 28.43, cream)
  box(x, 3.9, -22.47, -18.5, 28.43, 28.75, shadow)
  box(x, 3.74, -22.43, -18.58, 28.75, 30.27, stone)
  box(x, 2.65, -21.88, -18.88, 30.27, 30.64, cream)
  // Four silhouettes in the attic, alternating the weight-bearing leg.
  const s = Math.sign(x) * (Math.abs(x) > 10 ? 1 : -1)
  for (const a of sides) {
    box(x + a * 0.34, 0.46, d - 0.37, d + 0.36, 30.64, 32.61, a === s ? stone : pink)
    box(x + a * 0.34, 0.5, d - 0.34, d + 0.57, 30.64, 30.92, cream)
  }
  turn(
    x,
    d,
    [
      [31.87, 0.86],
      [33.1, 0.57, stone],
      [34.16, 0.78, cream],
      [34.52, 0.31, stone],
      [34.78, 0.29, pink],
      [34.89, 0.43, stone],
      [35.42, 0.4, cream],
      [35.66, 0, stone],
    ],
    8,
  )
  box(x + s * 0.78, 0.42, d - 0.4, d + 0.36, 32.48, 34.08, pink)
  box(x - s * 0.74, 0.41, d - 0.25, d + 0.42, 33.04, 34.2, stone)
  box(x - s * 0.49, 0.87, d + 0.12, d + 0.78, 33, 33.43, cream)
  if (Math.abs(x) > 10)
    turn(
      x,
      d,
      [
        [35.29, 0.65],
        [35.41, 0.66, pink],
        [35.49, 0.43, cream],
        [35.79, 0, stone],
      ],
      8,
    )
}

function niche({ box, panel, arch, face }, x) {
  box(x, 4.74, -22.51, -20.15, landing, 4.13, pink)
  box(x, 4.5, -22.43, -20.34, 4.13, 21.45, stone)
  // Shallow segmental pediment over the little round-headed aedicule.
  const point = (i, r, d) => [x + r * Math.sin(i * 0.12), 10.83 + r * Math.cos(i * 0.12), d]
  for (let i = -6; i < 6; i++) {
    face([[x, 13.29, -20.14], point(i, 3.48, -20.14), point(i + 1, 3.48, -20.14)], pink)
    face(
      [
        point(i, 3.48, -20.14),
        point(i, 3.48, -19.59),
        point(i + 1, 3.48, -19.59),
        point(i + 1, 3.48, -20.14),
      ],
      shadow,
    )
    face(
      [
        point(i, 3.48, -19.59),
        point(i, 3.67, -19.59),
        point(i + 1, 3.67, -19.59),
        point(i + 1, 3.48, -19.59),
      ],
      cream,
    )
    face(
      [
        point(i, 3.67, -19.59),
        point(i, 3.67, -20.5),
        point(i + 1, 3.67, -20.5),
        point(i + 1, 3.67, -19.59),
      ],
      stone,
    )
  }
  panel(x, 4.06, -20.31, 5.6, 13.48, shadow)
  box(x, 4.4, -20.98, -19.51, 5.4, 5.97, cream)
  for (const s of sides) {
    box(x + s * 1.82, 0.48, -20.58, -19.78, 5.97, 13.33, stone)
    box(x + s * 1.82, 0.66, -20.53, -19.63, 12.78, 13.28, cream)
  }
  arch(
    x,
    10.64,
    [
      [0, -20.24],
      [1.48, -20.24, dark],
      [1.48, -20.09, pink],
      [1.61, -20.09, cream],
    ],
    12,
  )
  panel(x, 2.96, -20.24, 5.98, 10.64, dark)
  box(x, 4.26, -20.58, -19.61, 13.28, 13.78, cream)
  // Geometric stone animal reliefs and circular seals above them.
  const s = Math.sign(x)
  box(x, 2.89, -20.43, -19.69, 6.08, 6.72, pink)
  box(x - s * 0.29, 1.77, -20.39, -19.72, 7.51, 8.81, stone)
  for (const a of sides) box(x + a * 0.68, 0.44, -20.32, -19.79, 6.72, 7.69, pink)
  box(x + s * 0.82, 0.92, -20.36, -19.55, 7.96, 9.14, cream)
  box(x + s * 0.94, 0.65, -20.13, -19.37, 7.91, 8.31, pink)
  panel(x + s * 1.08, 0.12, -19.52, 8.69, 8.82, dark)
  panel(x + s * 1.17, 0.18, -19.34, 8.09, 8.25, shadow)
  if (s === 1) {
    box(x - 0.24, 1.1, -20.33, -19.91, 8.56, 9.3, pink)
    face(
      [
        [x + 0.55, 8.92, -19.5],
        [x + 0.85, 8.92, -19.5],
        [x + 0.38, 9.57, -19.5],
      ],
      cream,
    )
  } else {
    box(x - 0.53, 0.36, -20.36, -19.62, 9.09, 9.33, pink)
  }
  arch(
    x,
    19.7,
    [
      [0, -20.2],
      [1.17, -20.2, pink],
      [1.26, -20.1, shadow],
      [1.44, -20.1, cream],
      [1.44, -20.38, pink],
    ],
    24,
    true,
  )
  arch(
    x,
    19.7,
    [
      [0, -20.11],
      [0.66, -20.11, stone],
    ],
    12,
    true,
  )
}

function memorial(m) {
  const { box, panel } = m
  vestibule(m)
  for (const s of sides) {
    box(12.25 * s, 13.5, -31.95, -22.2, landing, 24.95, stone)
    column(m, s * 7.63)
    column(m, s * 15.37)
    // Both niches stand proud of the four mapped pilasters.
    niche(m, s * 11.5)
    for (let i = 0; i < 17; i++) panel(s * 18.32, 1.29, -22.14, 5 + i * 1.17, 5.04 + i * 1.17, pink)
  }
  // The narrow attic windows and cap conceal the tile's extra height.
  box(0, 38.1, -31.97, -21.94, 24, 35.97, stone)
  box(0, 38.58, -31.94, -21.63, 24.57, 25.1, pink)
  box(0, 38.42, -31.92, -21.47, 25.1, 25.42, cream)
  inscription(m, 'THEODORE ROOSEVELT', 25.87, -21.86, 0.097, shadow)
  box(0, 39, -32.01, -21.43, 26.95, 27.31, pink)
  for (let i = -23; i <= 23; i++) box(i * 0.82, 0.41, -21.97, -21.02, 27.31, 27.79, cream)
  box(0, 39.4, -32.05, -20.8, 27.79, 28.31, cream)
  box(0, 38.8, -32.09, -21.1, 28.31, 28.58, shadow)
  box(0, 38.65, -31.99, -21.34, 28.58, 29.1, pink)
  box(0, 37.78, -31.9, -21.66, 29.1, 35.95, stone)
  for (let i = 0; i < 5; i++) panel(0, 37.75, -21.6, 30.1 + i * 1.15, 30.14 + i * 1.15, pink)
  box(0, 38.58, -32.18, -21.03, 35.95, 36.62, cream)
  box(0, 38.29, -32.07, -20.48, 36.62, 46.74, 0x8b766d)
  for (let i = -8; i <= 8; i++) {
    panel(i * 2.15, 1.43, -20.42, 38.5, 43.8, dark)
    panel(i * 2.15, 1.13, -20.36, 38.68, 43.51, glass)
    panel(i * 2.15, 0.1, -20.3, 38.55, 43.62, bronze)
  }
  box(0, 39.41, -32.15, -20.05, 44.5, 45, shadow)
  box(0, 39.58, -32.16, -19.88, 46.74, 47.11, pink)
}

// The older galleries recede twice beyond the memorial, with red roof tiles
// and broad circular corner pavilions. The south corner follows the diagonal
// return of 77th; the north one is set farther back from the avenue.
function wing({ box, panel, face, turn }, s) {
  const red = 0x994f43,
    patina = 0x567671
  box(s * 24, 10.6, -37.8, -30.79, 0, 46.9, pink)
  box(s * 24, 10.87, -38, -30.2, 32.5, 33.36, cream)
  box(s * 24, 10.91, -38, -30.3, 46.9, 47.2, stone)
  box(s * 51.51, 45, -38.2, -36.27, -1.45, 46.94, 0xc29e84)
  for (let i = 0; i < 9; i++) {
    const x = (31.65 + i * 5) * s
    box(x, 4.85, -36.72, -35.99, 1.08, 32.34, pink)
    for (const y of [2.42, 9.45, 17.36, 25.1]) {
      const h = y === 2.42 ? 3.48 : 5.62
      box(x, 3.07, -36.09, -35.69, y - 0.33, y, stone)
      for (const a of sides) {
        const u = x + a * 0.75
        panel(u, 1.31, -35.88, y, y + h, dark)
        panel(u, 1.01, -35.81, y + 0.23, y + h - 0.19, glass)
        panel(u, 1.24, -35.75, y + h * 0.68, y + h * 0.68 + 0.2, bronze)
      }
    }
    const a = x - 2.46,
      b = x + 2.46
    face(
      [
        [a, 34, -36.05],
        [b, 34, -36.05],
        [b, 46.85, -36.13],
        [a, 46.85, -36.13],
      ],
      i % 2 ? red : 0x935045,
    )
    box(x, 2.32, -36.43, -35.58, 35.32, 38.42, shadow)
    box(x, 2.51, -36.71, -35.39, 38.42, 38.91, patina)
    panel(x, 1.63, -35.48, 35.61, 38.28, glass)
  }
  for (const y of [7, 16, 31.9, 33.11, 46.55])
    box(s * 51.48, 45.18, -37.75, -35.41, y, y + 0.9, y > 39 ? patina : stone)
  for (const a of sides) {
    const x = s * 24 + a * 2.28
    for (const y of [6.8, 15.35, 23.9, 35, 40.74]) {
      const h = y > 30 ? 4 : 6.96
      box(x, 3.31, -31.4, -30.6, y - 0.46, y, cream)
      panel(x, 3.08, -30.73, y, y + h, shadow)
      panel(x, 2.63, -30.65, y + 0.18, y + h - 0.35, glass)
      panel(x, 0.23, -30.56, y, y + h, stone)
      panel(x, 2.64, -30.54, y + 0.56 * h, y + 0.56 * h + 0.26, stone)
    }
  }
  const x = s * 78.8,
    d = s > 0 ? -40.9 : -37.25
  turn(
    x,
    d,
    [
      [-1.45, 6.8],
      [7.2, 6.8, shadow],
      [7.45, 7.17, stone],
      [8, 7.17, cream],
      [8.38, 6.71, shadow],
      [31, 6.71, pink],
      [31.66, 7.13, stone],
      [32.25, 7.13, cream],
      [32.79, 6.53, shadow],
      [44.55, 6.53, pink],
      [45.17, 7.07, stone],
      [45.84, 7.07, cream],
      [46.42, 6.5, shadow],
      [47.64, 6.49, red],
      [56.47, 0.45, 0xab6354],
      [57, 0.49, patina],
      [58, 0, patina],
    ],
    24,
  )
  for (let i = -4; i <= 4; i++) {
    const t = (i * Math.PI) / 6,
      c = Math.cos(t),
      a = Math.sin(t)
    const p = (w, y, r) => [x + w * c + r * a, y, d - w * a + r * c]
    for (const y of [1.97, 10, 17.22, 24.44, 34.21, 39.1]) {
      const r = y < 8 ? 6.86 : y < 32 ? 6.77 : 6.59,
        h = y > 32 ? 4.04 : 5.2
      for (const b of sides)
        face([p(0.12 * b, y, r), p(1.12 * b, y, r), p(1.12 * b, y + h, r), p(0.12 * b, y + h, r)], glass)
    }
  }
}

export function amnh() {
  const batch = new Batch()
  const m = frame(batch)
  terrace(m)
  memorial(m)
  for (const s of sides) wing(m, s)
  return batch.pack()
}
