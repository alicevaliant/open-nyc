import { Batch } from './tiles.js'

// George B. Post's 18 Broad Street. The two overlapping tile shells retain
// the footprint and roof (3782590822, 3782590832, © OpenStreetMap contributors).
// Local x runs toward Wall St from the portico axis, d out over Broad St.
// Proportions interpreted from historical and recent photos and the LP-1529
// description summarized at en.wikipedia.org/wiki/New_York_Stock_Exchange_Building.
// Details, colors and the allegorical group are illustrative, not a survey.
const a = 0.42520525,
  b = 0.90509695,
  pitch = 4.54,
  sides = [-1, 1]
const marble = 0xeadfcc,
  granite = 0xc9bcab,
  white = 0xfff6e4,
  ash = 0xab9c8c,
  shade = 0x72655c,
  bronze = 0x624b34,
  brass = 0xe9b65b,
  iron = 0x26242a,
  glass = 0x3e4a5c,
  amber = 0xf7c97e

function frame(batch) {
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, y, d]) =>
      batch.vertex(
        -600.301 + a * x + b * d,
        y - 0.68,
        790.593 - b * x + a * d,
        color,
        kind === -2 ? d : light,
        kind,
        kind === -2 ? x : 0,
      ),
    )
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  function panel(x, width, d, lo, hi, color, kind) {
    const l = x - width / 2,
      r = x + width / 2
    face(
      [
        [l, lo, d],
        [r, lo, d],
        [r, hi, d],
        [l, hi, d],
      ],
      color,
      1,
      kind,
    )
  }
  // Applied moldings have a shaded underside and returns, no buried back.
  function box(x, width, back, d, lo, hi, color) {
    panel(x, width, d, lo, hi, color)
    for (const s of sides) {
      const u = x + (s * width) / 2,
        h = s > 0 ? hi : lo
      face(
        [
          [u, lo, back],
          [u, lo, d],
          [u, hi, d],
          [u, hi, back],
        ],
        color,
        s > 0 ? 0.7 : 0.85,
      )
      face(
        [
          [u, h, back],
          [u, h, d],
          [2 * x - u, h, d],
          [2 * x - u, h, back],
        ],
        color,
        s > 0 ? 1.06 : 0.58,
      )
    }
  }
  return { face, panel, box }
}

// Raised rosettes in the frieze, consoles and corner volutes.
function rosette(face, x, y, d, r) {
  const p = (k, radius, depth) => [
    x + r * radius * Math.cos((k * Math.PI) / 5),
    y + r * radius * Math.sin((k * Math.PI) / 5),
    d + depth * r,
  ]
  for (let k = 0; k < 10; k++) {
    face([p(k, 1, 0), p(k + 1, 1, 0), p(k + 1, 0.79, 0.2), p(k, 0.79, 0.2)], k % 2 ? marble : granite)
    face([p(k, 0.7, 0.15), p(k + 1, 0.7, 0.15), [x, y, d + r * 0.53]], k % 2 ? ash : granite)
  }
}

function fanlight({ face, panel, box }, x, r, lo, y) {
  panel(x, r * 2, 0.73, lo, y, iron)
  for (const s of sides) {
    panel(x + s * r * 0.47, r * 0.84, 0.75, lo + 0.1, y - 0.08, glass)
    panel(x + s * r * 0.47, r * 0.84, 0.77, y - 0.84, y - 0.76, bronze)
  }
  const p = (i, radius, d) => [
    x + radius * Math.cos((i * Math.PI) / 12),
    y + radius * Math.sin((i * Math.PI) / 12),
    d,
  ]
  for (let i = 0; i < 12; i++) {
    face([[x, y, 0.73], p(i, r, 0.73), p(i + 1, r, 0.73)], i % 2 ? iron : glass)
    face(
      [p(i, r, 0.73), p(i + 1, r, 0.73), p(i + 1, r + 0.18, 0.87), p(i, r + 0.18, 0.87)],
      i % 2 ? ash : granite,
    )
    if (i % 2) face([[x, y, 0.75], p(i - 0.08, r, 0.75), p(i + 0.08, r, 0.75)], bronze)
  }
  for (const s of sides) {
    const u = x + s * 0.51
    face(
      [
        [x, y + r - 0.14, 0.95],
        [u, y + r + 0.04, 0.83],
        [u + s * 0.33, y + r + 0.43, 0.9],
        [x, y + r + 0.13, 1.04],
      ],
      ash,
    )
  }
  box(x, 0.36, 0.7, 1.12, y + r - 0.12, y + r + 0.36, marble)
  box(x, 0.52, 0.78, 1.17, y + r + 0.33, y + r + 0.44, white)
}

function door({ panel, box }, x, y) {
  panel(x, 2.18, 0.73, y, y + 2.91, iron)
  panel(x, 1.93, 0.75, y + 2.43, y + 2.78, amber, 9)
  for (let i = -3; i <= 3; i++) panel(x + i * 0.25, 0.03, 0.78, y + 2.41, y + 2.8, bronze)
  for (const s of sides) {
    const u = x + s * 0.49
    panel(u, 0.94, 0.76, y, y + 2.35, bronze)
    panel(u, 0.76, 0.78, y + 0.3, y + 2.26, glass)
    panel(u, 0.86, 0.8, y + 0.04, y + 0.25, brass)
    panel(u, 0.86, 0.8, y + 0.93, y + 1.02, iron)
    box(x + s * 0.12, 0.045, 0.76, 0.9, y + 0.82, y + 1.33, brass)
    box(x + s * 1.2, 0.22, 0.67, 0.93, y, y + 2.94, ash)
  }
}

function podium(m) {
  const { box, panel, face } = m
  // Split the podium at the first course so walkSurface retains its footprint
  // without treating the projecting stone balconies as ground-level obstacles.
  box(-3.35, 41.5, -0.3, 0.7, -1.4, 1.32, granite)
  box(-3.35, 41.5, -0.3, 0.7, 1.32, 8.8, granite)
  for (let j = 1; j < 13; j++) {
    const y = j * 0.66
    panel(-3.35, 41.5, 0.71, y, y + 0.026, ash)
    for (let i = -5; i < 4; i++) panel((i + (j % 2) * 0.5) * pitch, 0.026, 0.71, y - 0.63, y, ash)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch
    door(m, x, Math.abs(i) < 2 ? 0.51 : 0)
    fanlight(m, x, 0.92, 4.66, 6.48)
    // Short stone balustrades on projecting scrolled consoles.
    box(x, 3.92, 0.7, 1.54, 3.48, 3.73, marble)
    box(x, 3.67, 1.28, 1.57, 4.45, 4.61, white)
    panel(x, 3.5, 1.3, 3.73, 4.45, shade)
    for (let k = -5; k <= 5; k++) {
      const u = x + k * 0.262
      panel(u, 0.105, 1.49, 3.73, 4.45, marble)
      panel(u, 0.19, 1.52, 3.81, 4.08, white)
      panel(u, 0.205, 1.52, 4.32, 4.42, granite)
    }
    for (const s of sides) {
      const u = x + s * 1.51
      box(u, 0.34, 0.68, 1.13, 2.68, 3.27, ash)
      box(u, 0.4, 0.68, 1.33, 3.03, 3.43, granite)
      rosette(face, u, 3.13, 1.35, 0.18)
      box(u, 0.5, 0.68, 1.46, 3.32, 3.48, marble)
      box(x + s * 1.64, 0.38, 1.02, 1.54, 3.73, 4.45, marble)
    }
  }
  for (let k = 0; k < 3; k++)
    box(0, 13.96 - k * 0.46, 0.7, 2.48 - k * 0.39, k * 0.17, (k + 1) * 0.17, marble)
  fanlight(m, -20.62, 1.86, 3.2, 5.25)
  for (const s of sides) box(-20.62 + s * 1.67, 0.7, 0.7, 1.13, 0, 2.94, marble)
  door(m, -20.62, 0)
  box(-20.62, 4.46, 0.68, 1.29, 2.94, 3.21, white)
  box(-3.35, 41.5, 0.5, 1.11, 8.48, 8.82, ash)
  box(0, 34.8, 0.52, 2.68, 8.82, 9.21, marble)
  box(0, 34.68, 0.58, 2.56, 9.21, 9.37, white)
}

function column({ box, face }, x) {
  box(x, 2.14, 0.36, 2.5, 9.37, 9.67, marble)
  const p = (i, y, r) => [
    x + r * Math.sin((i * Math.PI) / 10),
    y,
    1.43 + r * Math.cos((i * Math.PI) / 10),
  ]
  const rings = [
    [9.67, 0.86],
    [9.78, 1.04, white],
    [9.92, 0.87, granite],
    [10.04, 0.96, marble],
    [10.16, 0.84, white],
    [23.49, 0.7, marble],
    [23.56, 0.8, white],
    [23.69, 0.78, ash],
    [25.04, 1.08, ash],
  ]
  for (let i = 0; i < 20; i++) {
    const light = 0.83 + 0.18 * Math.cos(((i + 2) * Math.PI) / 10)
    for (let k = 1; k < rings.length; k++) {
      const [y, r] = rings[k - 1],
        [h, R, color] = rings[k]
      if (k === 5) {
        const foot = p(i + 0.5, y, r - 0.064),
          neck = p(i + 0.5, h, R - 0.06)
        for (const j of [i, i + 1])
          face([p(j, y, r), foot, neck, p(j, h, R)], color, light * (i === j ? 0.77 : 1.13))
      } else face([p(i, y, r), p(i + 1, y, r), p(i + 1, h, R), p(i, h, R)], color, light)
    }
    if (i % 2) continue
    for (let k = 0; k < 3; k++) {
      const j = i + (k % 2),
        y = 23.61 + k * 0.41,
        r = 0.78 + k * 0.12
      const tip = p(j, y + 0.46, r + 0.45),
        fold = p(j, y + 0.37, r + 0.26)
      for (const s of sides) {
        const edge = p(j + 0.84 * s, y + 0.56, r + 0.19)
        face([p(j, y, r), p(j + 0.5 * s, y + 0.05, r), edge, fold], s > 0 ? granite : marble, light)
        face([fold, edge, tip], white, light)
      }
    }
  }
  for (const s of sides) rosette(face, x + s * 0.87, 24.84, 2.51, 0.23)
  box(x, 2.41, 0.23, 2.63, 25.04, 25.37, white)
}

function colonnade(m) {
  const { panel, box, face } = m
  box(0, 30, 0.03, 0.21, 9.33, 25.37, iron)
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch
    // Dark iron tracery across a single 29 m window. Vary sky reflections
    // by column, with a few lamps visible deep behind the mullions.
    for (let j = -2; j <= 2; j++)
      for (let k = 0; k < 10; k++) {
        const y = 9.55 + k * 1.56
        const lit = (5 * i + 13 * j + k * 7) % 17 === 0
        panel(
          x + j * 0.88,
          0.81,
          0.24,
          y,
          y + 1.46,
          lit ? 0xb98c5e : [glass, 0x536479, 0x445568, 0x657287][(i + j + Math.floor(k / 3) + 8) % 4],
          lit ? 9 : 0,
        )
      }
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 1.12
      face(
        [
          [u - 0.14, 25.34, 1.17],
          [u + 0.14, 25.34, 1.17],
          [u + 0.14, 25.34, 1.46],
          [u - 0.14, 25.34, 1.46],
        ],
        amber,
        1,
        9,
      )
    }
    // Wrought iron gallery rails with bright caps and narrow pickets.
    box(x, 3.4, 1.64, 1.76, 10.32, 10.4, iron)
    for (let j = -9; j <= 9; j++) panel(x + j * 0.17, 0.05, 1.72, 9.37, 10.32, iron)
    if (i < 3) {
      box(x + pitch / 2, 0.2, 0.2, 0.36, 9.43, 25.28, iron)
      column(m, x + pitch / 2)
    }
  }
  for (const s of sides) {
    const x = s * 15.83
    box(x, 2.84, 0.05, 2.3, 9.37, 25.36, marble)
    box(x, 3.06, 0.02, 2.52, 9.42, 9.8, white)
    for (let j = 0; j < 15; j++) panel(x, 2.84, 2.31, 10 + j * 0.92, 10.025 + j * 0.92, granite)
    box(x, 2.94, 0.03, 2.48, 23.62, 25.13, ash)
    for (let j = -3; j <= 3; j++) {
      const u = x + j * 0.42
      box(u, 0.24, 2.47, 2.68, 23.71, 24.85, marble)
      box(u, 0.38, 2.53, 2.81, 24.66, 24.98, white)
    }
    box(x, 3.14, 0.02, 2.69, 25.05, 25.37, marble)
  }
}

// Loose Roman capitals in gilt, cut from strokes and lit at night.
const glyphs = {
  N: '00064046',
  E: '46060040 0333',
  W: '0610233046',
  Y: '062346 2320',
  O: '011030414536160501',
  R: '00063645443303 2340',
  K: '0006 0246 1340',
  S: '453616050413334241301001',
  T: '0646 2620',
  C: '4536160501103041',
  X: '0640 0046',
  H: '0006 0343 4046',
  A: '002640 1333',
  G: '45361605011030414323',
}
function inscription({ face, box, panel }) {
  const name = 'NEW YORK STOCK EXCHANGE'
  box(0, 17.94, 2.38, 2.57, 26.05, 27.29, granite)
  panel(0, 17.58, 2.59, 26.14, 27.18, shade)
  for (let j = 0; j < name.length; j++) {
    if (name[j] === ' ') continue
    for (const line of glyphs[name[j]].split(' '))
      for (let k = 2; k < line.length; k += 2) {
        const dx = (line[k] - line[k - 2]) * 0.121,
          dy = (line[k + 1] - line[k - 1]) * 0.109,
          t = 0.042 / Math.hypot(dx, dy)
        const p = (u, v) => [
          (j - 11) * 0.689 - 0.242 + line[k - 2] * 0.121 + dx * u + dy * v * t,
          26.32 + line[k - 1] * 0.109 + dy * u - dx * v * t,
          2.61,
        ]
        face([p(0, 1), p(0, -1), p(1, -1), p(1, 1)], brass, 1, 9)
      }
  }
}

// Angled silhouettes run down both rakes: standing Integrity, two children,
// laborers bent over their work and reclining figures at the low ends.
function group({ face }) {
  // Sweep a polygonal cross-section around each drawn contour. The last
  // coordinate places a limb in front of the drapery or against the stone.
  function carve(side, color, sections, n = 6) {
    let ring
    for (let j = 0; j < sections.length; j++) {
      const [x, y, r, d] = sections[j],
        [u, v] = sections[Math.max(0, j - 1)],
        [U, V] = sections[Math.min(sections.length - 1, j + 1)],
        normal = Math.atan2(V - v, U - u) - Math.PI / 2
      const next = []
      for (let i = 0; i < n; i++) {
        const t = (i * Math.PI * 2) / n,
          w = r * Math.cos(t)
        next.push([
          side * (x + Math.cos(normal) * w),
          29.08 + y + Math.sin(normal) * w,
          d + 0.73 * r * Math.sin(t),
        ])
      }
      if (ring)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n
          const points = [ring[i], next[i]]
          if (r) points.push(next[k])
          if (sections[j - 1][2]) points.push(ring[k])
          face(points, color, 0.71 + 0.33 * Math.sin(((i + 0.5) * Math.PI * 2) / n))
        }
      ring = next
    }
  }
  function head(s, x, y, r, d) {
    carve(s, white, [
      [x - 0.08, y - r, 0, d],
      [x - 0.045, y - r * 0.27, r, d + 0.08],
      [x, y + r * 0.61, r * 0.88, d],
      [x, y + r, 0, d - 0.07],
    ])
  }
  carve(
    1,
    white,
    [
      [0, 0.1, 0, 2.27],
      [0, 0.34, 1.09, 2.31],
      [0, 2.86, 0.59, 2.28],
      [0, 3.62, 0.77, 2.42],
      [0, 3.99, 0.31, 2.49],
      [0, 4.18, 0, 2.55],
    ],
    10,
  )
  head(1, 0, 4.39, 0.38, 2.63)
  // One attendant holds a wheel, another a long-handled tool.
  rosette(face, -6.86, 29.61, 2.65, 0.5)
  carve(1, white, [
    [8.8, 1.32, 0, 2.67],
    [8.91, 1.41, 0.09, 2.72],
    [9.62, 0.07, 0.086, 2.86],
    [9.67, 0, 0, 2.86],
  ])
  for (const s of sides) {
    // Mantle, open hands and deeply folded hem.
    carve(s, granite, [
      [0.31, 1.31, 0, 1.99],
      [1.36, 1.73, 0.46, 2.09],
      [1.56, 2.83, 0.27, 2.2],
      [1.23, 3.68, 0, 2.38],
    ])
    carve(s, marble, [
      [0.31, 3.72, 0, 2.55],
      [0.71, 3.73, 0.28, 2.55],
      [1.29, 3.45, 0.2, 2.73],
      [1.94, 3.58 + s * 0.21, 0.14, 2.97],
      [2.19, 3.62 + s * 0.28, 0, 3.1],
    ])
    for (const x of [0.26, 0.74])
      carve(s, marble, [
        [x, 0.18, 0, 2.85],
        [x, 0.34, 0.18, 2.83],
        [x * 0.67, 1.84, 0.12, 2.81],
        [x * 0.49, 2.8, 0, 2.71],
      ])
    head(s, 1.61, 1.08, 0.26, 2.71)
    carve(s, marble, [
      [1.61, 1.03, 0, 2.65],
      [1.58, 0.72, 0.26, 2.66],
      [1.65, 0.28, 0.32, 2.75],
      [2.14, 0.43, 0.18, 2.84],
      [2.58, 0, 0, 2.95],
    ])
    carve(s, white, [
      [1.48, 0.92, 0, 2.74],
      [1.75, 0.62, 0.14, 2.89],
      [2.16, 0.49, 0, 3.14],
    ])
    head(s, 2.92, 2.84, 0.34, 2.51)
    carve(s, marble, [
      [2.78, 2.71, 0, 2.44],
      [3.55, 2.86, 0.55, 2.35],
      [4.23, 1.82, 0.48, 2.34],
      [4.87, 0.95, 0.25, 2.51],
      [5.47, 0, 0, 2.61],
    ])
    carve(s, white, [
      [3.59, 2.93, 0, 2.39],
      [3.37, 2.32, 0.23, 2.67],
      [3.08, 1.66, 0.15, 2.72],
      [2.59, 1.1, 0, 2.75],
    ])
    carve(s, marble, [
      [4.35, 2.08, 0, 2.42],
      [4.03, 1.41, 0.37, 2.62],
      [3.48, 0.95, 0.25, 2.67],
      [3.85, 0, 0, 2.68],
    ])
    head(s, 5.98, 2.64, 0.31, 2.36)
    carve(s, granite, [
      [6.45, 0, 0, 2.3],
      [6.21, 0.23, 0.82, 2.24],
      [5.86, 1.72, 0.46, 2.31],
      [5.98, 2.21, 0.53, 2.4],
      [5.94, 2.48, 0, 2.42],
    ])
    carve(s, white, [
      [6.48, 2.34, 0, 2.5],
      [6.44, 1.82, 0.23, 2.61],
      [5.87, 1.14, 0, 2.76],
    ])
    head(s, 8.78, 1.73, 0.3, 2.44)
    carve(s, marble, [
      [8.81, 1.55, 0, 2.43],
      [8.26, 1.38, 0.44, 2.4],
      [7.71, 0.37, 0.33, 2.41],
      [8.68, 0.31, 0.26, 2.61],
      [9.62, 0, 0, 2.71],
    ])
    carve(s, white, [
      [8.38, 1.51, 0, 2.69],
      [8.55, 0.94, 0.18, 2.82],
      [9.47, 0.31, 0, 2.84],
    ])
    head(s, 10.44, 0.87, 0.27, 2.58)
    carve(s, marble, [
      [10.14, 0, 0, 2.57],
      [10.77, 0.64, 0.22, 2.51],
      [11.57, 0.64, 0.42, 2.46],
      [12.83, 0.31, 0.23, 2.43],
      [14.25, 0, 0, 2.34],
    ])
    carve(s, white, [
      [11.17, 0.71, 0, 2.68],
      [11.31, 0.24, 0.17, 2.79],
      [10.39, 0, 0, 2.83],
    ])
  }
}

function pediment(m) {
  const { box, panel, face } = m
  for (const [w, d, lo, hi, color] of [
    [34.61, 2.48, 25.37, 25.86, marble],
    [34.84, 2.7, 25.86, 26.04, white],
    [34.46, 2.4, 26.04, 27.32, ash],
    [34.72, 2.58, 27.32, 27.45, white],
    [34.74, 2.7, 27.45, 27.82, shade],
    [35.11, 3, 27.82, 28.08, marble],
    [35.26, 2.5, 28.08, 28.74, ash],
    [35.53, 3.35, 28.74, 29.08, white],
  ])
    box(0, w, 0.12, d, lo, hi, color)
  inscription(m)
  for (let i = -60; i <= 60; i++) panel(i * 0.285, 0.17, 2.72, 27.49, 27.76, marble)
  for (let i = -15; i <= 15; i++) box(i * 1.13, 0.43, 2.49, 3.18, 28.14, 28.74, marble)
  face(
    [
      [-17.48, 29.08, 1.83],
      [17.48, 29.08, 1.83],
      [0, 34.94, 1.83],
    ],
    shade,
  )
  for (const s of sides) {
    for (let j = 0; j < 9; j++) rosette(face, s * (8.53 + j * 1.04), 26.67, 2.62, 0.45)
    const slope = (x, y, d) => [s * x, 34.94 - (x * 5.86) / 17.48 + y, d]
    const profile = [
      [0, 1.8],
      [0, 2.68],
      [0.26, 2.79],
      [0.26, 3.49],
      [0.53, 3.49],
      [0.66, 3.21],
      [0.82, 3.3],
      [0.82, 0.3],
    ]
    for (let i = 1; i < profile.length; i++) {
      const l = profile[i - 1],
        r = profile[i]
      face(
        [slope(0, ...l), slope(17.48, ...l), slope(17.48, ...r), slope(0, ...r)],
        i % 2 ? granite : marble,
        i === 3 ? 0.63 : 1,
      )
    }
    for (let i = 1; i <= 15; i++) {
      const x = i * 1.12
      box(s * x, 0.42, 1.87, 3.14, slope(x, -0.16)[1], slope(x, 0.19)[1], marble)
    }
  }
  group(m)
}

function attic({ box, panel }) {
  // The retained roof is 45 m high. Return to its edge behind a perforated
  // parapet; continue the two-bay southern wing past the double-height arch.
  box(-3.35, 41.5, -0.16, 0.14, 8.82, 45.65, marble)
  box(-20.67, 6.8, 0.12, 0.53, 8.82, 43.61, granite)
  for (const x of [-21.98, -19.38])
    for (let i = 0; i < 8; i++) {
      const y = 10.32 + 4.16 * i
      panel(x, 1.41, 0.55, y, y + 2.53, iron)
      panel(x, 1.21, 0.57, y + 0.09, y + 1.16, i === 4 ? amber : glass, i === 4 ? 9 : 0)
      panel(x, 1.21, 0.57, y + 1.25, y + 2.34, glass)
      box(x, 1.6, 0.5, 0.82, y - 0.12, y + 0.05, white)
    }
  for (const s of sides) {
    box(s * 16.17, 2.08, 0.1, 0.48, 29.08, 43.42, granite)
    box(s * 13.96, 0.23, 0.1, 0.42, 29.08, 41.91, white)
  }
  box(0, 28, 0.09, 0.41, 41.7, 42.02, white)
  box(0, 26.59, 0.09, 0.35, 40.85, 41.11, granite)
  for (const [lo, hi, d, color] of [
    [42.88, 43.14, 0.63, ash],
    [43.14, 43.49, 0.94, marble],
    [43.49, 43.86, 1.26, white],
    [43.86, 44.18, 0.78, ash],
    [45.31, 45.77, 0.89, white],
  ])
    box(-3.35, 41.63, -0.11, d, lo, hi, color)
  for (let j = -4; j <= 4; j++) {
    const x = -3.35 + j * pitch
    panel(x, 3.66, 0.16, 44.18, 45.31, shade)
    for (let i = -3; i <= 3; i++) {
      const u = x + i * 0.48
      panel(u, 0.18, 0.58, 44.18, 45.31, marble)
      panel(u, 0.34, 0.62, 44.27, 44.72, white)
      panel(u, 0.34, 0.62, 45.12, 45.28, granite)
    }
    for (const s of sides) box(x + s * 2.03, 0.47, 0.19, 0.8, 44.18, 45.31, marble)
  }
}

function flags({ face, box }) {
  // Three raked poles, as for ceremonies on Broad. The stripes follow
  // the fall of the fabric rather than facing the viewer as billboards.
  for (const x of [-2 * pitch, 0, 2 * pitch]) {
    const pole = (t, i) => [
      x + 0.049 * Math.cos((i * Math.PI) / 2),
      9.48 + t * 3.83,
      2.16 + 4.23 * t + 0.062 * Math.sin((i * Math.PI) / 2),
    ]
    box(x, 0.29, 1.71, 2.41, 9.37, 9.75, bronze)
    for (let i = 0; i < 4; i++) face([pole(0, i), pole(0, i + 1), pole(1, i + 1), pole(1, i)], white)
    box(x, 0.15, 6.31, 6.47, 13.28, 13.44, brass)
    function cloth(u, v, offset = 0) {
      const wave = Math.sin(u * 12 + v * 6 + x) * v
      return [
        x + v * ((x < 0 ? -1.64 : 1.64) - 0.56 * u) + wave * 0.23 + offset,
        13.16 - 1.79 * u - 4.42 * v + 0.13 * wave,
        6.22 - 1.98 * u + v * (1.36 + u * 0.4),
      ]
    }
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 10; j++) {
        const u = i / 13,
          v = j / 10,
          w = (i + 1) / 13,
          h = (j + 1) / 10
        face(
          [cloth(u, v), cloth(w, v), cloth(w, h), cloth(u, h)],
          i < 7 && j < 4 ? 0x243b68 : i % 2 ? white : 0xb82e3c,
          0.86 + Math.sin(12 * u + v * 6 + x) * 0.14,
        )
      }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 6 - (i % 2); j++) {
        const u = (i + 1) * 0.054,
          v = (j + 0.5 + 0.5 * (i % 2)) / 15
        const p = (du, dv) => cloth(u + du, v + dv, x < 0 ? 0.018 : -0.018)
        face([p(-0.017, 0), p(0, 0.011), p(0.017, 0), p(0, -0.011)], white)
      }
  }
}

function apron({ face }) {
  // The tile has three disconnected footways across otherwise bare ground.
  // Join them with a shallow crossfall, leaving the entire plaza walkable.
  const bands = [
    [0, 0],
    [5.12, 0],
    [5.48, -0.12],
    [8.7, -0.12],
    [8.92, -0.12],
    [19.7, -0.12],
    [19.92, -0.12],
    [22, -0.12],
    [22.36, 0],
    [27.65, 0],
  ]
  for (let k = 1; k < bands.length; k++) {
    const [u, y] = bands[k - 1],
      [v, h] = bands[k]
    const stone = k === 4 || k === 6 ? shade : k === 5 ? 0xb4a398 : 0xd4cabb
    face(
      [
        [-24.09, y, u],
        [17.39, y, u],
        [17.39, h, v],
        [-24.09, h, v],
      ],
      stone,
      1,
      -2,
    )
    for (const x of [-24.09, 17.39])
      face(
        [
          [x, y, u],
          [x, h, v],
          [x, -1.32, v],
          [x, -1.32, u],
        ],
        ash,
      )
  }
  face(
    [
      [-24.09, 0, 27.65],
      [17.39, 0, 27.65],
      [17.39, -1.32, 27.65],
      [-24.09, -1.32, 27.65],
    ],
    ash,
  )
}

export function exchange() {
  const batch = new Batch(),
    m = frame(batch)
  apron(m)
  podium(m)
  attic(m)
  colonnade(m)
  pediment(m)
  flags(m)
  return batch.pack()
}
