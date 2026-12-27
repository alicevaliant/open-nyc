import { Batch } from './tiles.js'
import { parkPoint } from './relief.js'

// Cooper Hewitt. Wrap the 23 m shell in 14/4826/6155 (36231010), retaining
// its picking and collision. Plan © OpenStreetMap contributors (ODbL).
// Bay groups, materials and roofline: NYC LPC LP-0674; terrace and planting:
// https://www.cooperhewitt.org/garden/ . Elevations interpreted to fit the tile.
const stone = 0xe1ceb5,
  cream = 0xf8e8cd,
  shade = 0xab9180,
  joint = 0x786357
const brick = 0xa65d4d,
  slate = 0x50474a,
  copper = 0x608478,
  iron = 0x2f3235
const glass = 0x435a60,
  gold = 0xe5b65e
const sides = [-1, 1]

// In the garden frame x runs east, d downtown. Rotate that frame to
// work in metres across each elevation, positive d towards the street.
function frame(batch, c, s, light) {
  function face(points, color, tint = 1, kind = 0) {
    const ids = points.map(([x, y, d]) => {
      const p = parkPoint(902.4 + c * x - s * d, 2571.4 - s * x - c * d)
      return batch.vertex(p.x, y - 0.78, p.z, color, tint, kind)
    })
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  function panel(x, w, d, a, b, color, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2
    face(
      [
        [l, a, d],
        [r, a, d],
        [r, b, d],
        [l, b, d],
      ],
      color,
      light,
      kind,
    )
  }
  function box(x, w, back, front, a, b, color, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2
    const corners = (y) => [
      [l, y, back],
      [l, y, front],
      [r, y, front],
      [r, y, back],
    ]
    const lo = corners(a),
      hi = corners(b)
    face(lo, color, 0.64, kind)
    face(hi, color, 1.06, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], color, [0.87, light, 0.73, 0.76][i], kind)
    }
  }
  function turn(x, d, profile, n = 6) {
    const point = (i, [y, r]) => [
      x + r * Math.cos((i * 2 * Math.PI) / n),
      y,
      d + r * Math.sin((i * 2 * Math.PI) / n),
    ]
    for (let i = 0; i < n; i++)
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        const strip = [point(i, a), point(i + 1, a), point(i + 1, b)]
        if (b[1]) strip.push(point(i, b))
        face(strip, b[2], 0.94 + 0.13 * Math.sin((i * 2 * Math.PI) / n))
      }
  }
  return { face, panel, box, turn }
}

function bay({ face, panel, box }, x, d, pediment, entry) {
  // A rusticated ground story, round arch, splayed keystone and dark sash.
  const y = 7.24,
    sill = entry ? 0 : 4.1
  const point = (i, r, z) => [
    x + r * Math.cos((i * Math.PI) / 10),
    y + r * Math.sin((i * Math.PI) / 10),
    d + z,
  ]
  for (let i = 0; i < 10; i++) {
    face([[x, y, d + 0.08], point(i, 0.96, 0.08), point(i + 1, 0.96, 0.08)], glass)
    face(
      [point(i, 0.96, 0.09), point(i + 1, 0.96, 0.09), point(i + 1, 1.05, 0.09), point(i, 1.05, 0.09)],
      iron,
    )
    face(
      [point(i, 1.05, 0.1), point(i + 1, 1.05, 0.1), point(i + 1, 1.29, 0.1), point(i, 1.29, 0.1)],
      i % 2 ? stone : cream,
    )
  }
  face(
    [
      [x - 0.19, 8.2, d + 0.13],
      [x + 0.19, 8.2, d + 0.13],
      [x + 0.36, 8.87, d + 0.13],
      [x - 0.36, 8.87, d + 0.13],
    ],
    cream,
  )
  box(x, 0.61, d + 0.07, d + 0.36, 8.69, 8.89, stone)
  panel(x, 2.1, d + 0.08, sill, y, iron)
  panel(x, 1.92, d + 0.1, sill + 0.1, y, glass)
  panel(x, 1.91, d + 0.115, sill + 0.14, 5.55, entry ? gold : 0x819287, entry ? 9 : 0)
  panel(x, 2, d + 0.13, 5.55, 5.68, iron)
  if (entry) panel(x, 0.14, d + 0.14, sill, y, iron)
  else {
    box(x, 2.32, d - 0.05, d + 0.31, 3.92, 4.1, cream)
    panel(x, 1.6, d + 0.085, 0.75, 2.32, joint)
    for (let i = -3; i <= 3; i++) panel(x + i * 0.21, 0.06, d + 0.12, 0.75, 2.32, iron)
  }
  for (const [a, b] of [
    [10.46, 14.39],
    [16.54, 19.59],
  ]) {
    panel(x, 2.35, d + 0.04, a - 0.35, b + 0.42, joint)
    panel(x, 2.25, d + 0.06, a - 0.18, b + 0.4, stone)
    panel(x, 1.75, d + 0.08, a, b, iron)
    const mid = (a + b) / 2
    panel(x, 1.52, d + 0.1, a + 0.1, mid - 0.09, Math.abs(x) > 1 ? 0x71807c : 0xaca993)
    panel(x, 1.52, d + 0.1, mid + 0.06, b - 0.1, glass)
    for (const t of sides) panel(x + t * 1.05, 0.1, d + 0.11, a - 0.13, b + 0.24, cream)
    box(x, 2.36, d - 0.04, d + 0.32, a - 0.2, a, cream)
    box(x, 2.43, d - 0.03, d + 0.44, b + 0.23, b + 0.44, cream)
    if (a < 12) {
      panel(x, 0.36, d + 0.12, b - 0.19, b + 0.3, cream)
      if (pediment) {
        face(
          [
            [x - 1.2, b + 0.44, d + 0.23],
            [x + 1.2, b + 0.44, d + 0.23],
            [x, b + 1.03, d + 0.23],
          ],
          shade,
        )
        for (const t of sides)
          face(
            [
              [x + 1.21 * t, b + 0.44, d + 0.38],
              [x, b + 0.96, d + 0.38],
              [x, b + 1.11, d + 0.38],
              [x + 1.21 * t, b + 0.59, d + 0.38],
            ],
            cream,
          )
      }
    }
  }
}
function balcony({ panel, box }, x, w, d, y) {
  box(x, w, d - 0.05, d + 1.01, y - 0.36, y, stone)
  box(x, w + 0.18, d + 0.68, d + 1.07, y + 0.81, y + 0.98, cream)
  for (const t of sides) {
    box(x + t * (w / 2 - 0.24), 0.48, d, d + 1, y, y + 0.82, stone)
    box(x + t * (w / 2 - 0.5), 0.44, d, d + 0.76, y - 0.82, y - 0.36, shade)
  }
  const n = Math.ceil((w - 1) / 0.28)
  for (let i = 0; i < n; i++) {
    const u = x + (w - 1) * ((i + 0.5) / n - 0.5)
    panel(u, 0.13, d + 0.95, y, y + 0.81, stone)
    panel(u, 0.22, d + 0.98, y + 0.19, y + 0.42, cream)
  }
}
function dormer({ face, panel, box }, x, d) {
  box(x, 2.05, d - 2.8, d - 1.08, 23.9, 25.94, slate)
  panel(x, 1.53, d - 1.04, 24.3, 25.78, glass)
  panel(x, 0.1, d - 1, 24.3, 25.78, iron)
  const point = (i, z) => [
    x + 1.24 * Math.cos((i * Math.PI) / 8),
    25.94 + 0.65 * Math.sin((i * Math.PI) / 8),
    d + z,
  ]
  for (let i = 0; i < 8; i++) {
    face([[x, 25.94, d - 1], point(i, -1), point(i + 1, -1)], slate)
    face(
      [point(i, -0.85), point(i + 1, -0.85), point(i + 1, -2.8), point(i, -2.8)],
      i < 4 ? joint : slate,
    )
  }
}

function urn({ turn }, x, d, y) {
  turn(x, d, [
    [y, 0.27],
    [y + 0.31, 0.2, shade],
    [y + 0.71, 0.47, stone],
    [y + 0.97, 0.43, cream],
    [y + 1.05, 0.19, shade],
    [y + 1.32, 0, cream],
  ])
}

function elevation(m, west, north = false) {
  const { panel, box } = m
  const w = west ? 20.84 : 42,
    d = west ? 21 : 10.45
  const bays = west
    ? [-7.9, -3.28, 0, 3.28, 7.9]
    : [-17.42, -11.28, -8.22, -5.16, -2.55, 0, 2.55, 5.16, 8.22, 11.28, 17.42]
  const offsets = west ? [9.61] : [4.04, 13.38, 20.29]
  // Shallow central projection. Keep all corners beyond the irregular
  // footprint; leave full-height solids at the plinth for walkers.
  function course(a, b, out, color) {
    box(0, w + out * 2, d - 0.74, d + out, a, b, color)
    if (!west) box(0, 28 + out * 2, d - 0.11, d + 0.72 + out, a + 0.004, b - 0.004, color)
  }
  course(-0.45, 2.33, 0.06, shade)
  course(2.33, 3.12, 0.36, stone)
  course(3.12, 3.35, 0.51, cream)
  course(3.35, 9.04, 0, stone)
  course(9.04, 9.46, 0.35, cream)
  course(9.46, 20.72, 0, brick)
  course(20.72, 21.07, 0.18, stone)
  course(21.07, 21.81, 0.39, shade)
  course(21.81, 22.31, 0.83, stone)
  course(22.31, 22.51, 0.96, cream)
  course(22.51, 23.84, 0.36, shade)
  course(23.84, 24.04, 0.52, cream)
  const depth = (x) => d + (!west && Math.abs(x) < 14 ? 0.72 : 0)
  for (let i = 1; i < 13; i++) {
    const y = 3.35 + i * 0.43
    panel(0, w, d + 0.024, y, y + 0.037, shade)
    if (!west) panel(0, 28, d + 0.744, y, y + 0.037, shade)
  }
  for (let i = 0; i < w; i++) {
    const x = i + 0.5 - w / 2,
      z = depth(x)
    box(x, 0.35, z + 0.32, z + 0.74, 21.31, 21.81, stone)
    for (const t of sides) {
      panel(x + t * 0.25, 0.2, z + 0.39, 22.73, 23.84, joint)
      panel(x + t * 0.25, 0.08, z + 0.41, 23.18, 23.5, stone)
    }
  }
  for (const t of sides)
    for (const offset of offsets) {
      const x = t * offset,
        z = depth(x)
      panel(x, 1.53, z + 0.03, 9.46, 20.72, stone)
      for (let i = 1; i < 20; i++) panel(x, 1.53, z + 0.05, 9.46 + i * 0.56, 9.49 + i * 0.56, shade)
      box(x, 1.1, z - 0.2, z + 0.62, 22.55, 24.21, stone)
      if (offset > 9 && !west) urn(m, x, z + 0.17, 24.21)
    }
  for (const x of bays) {
    const z = depth(x)
    if (x === 0 && north) {
      box(x, 2.69, z - 0.04, z + 0.58, -0.15, 2.33, stone)
      box(x, 2.69, z - 0.04, z + 0.58, 2.33, 9, stone)
    }
    bay(m, x, north && x === 0 ? z + 0.58 : z, x === 0 || Math.abs(x) > 16, x === 0 && !west)
    if (Math.abs(x) > 16) balcony(m, x, 2.82, z, 10.3)
    if (Math.abs(x) <= 12 && Math.abs(x) > 1) dormer(m, x, z)
  }
  balcony(m, 0, west ? 9.49 : 7.72, depth(0), 10.27)
  if (north) {
    // Suspended, scallop-edged metal and glass entrance canopy.
    for (let i = -6; i < 6; i++) {
      const p = (j, z) => [j * 0.4, 5.27 + 0.67 * Math.cos((j * Math.PI) / 12), z]
      m.face([p(i, 11.23), p(i + 1, 11.23), p(i + 1, 16.4), p(i, 16.4)], i % 2 ? 0x97b5af : copper)
      m.face([p(i, 16.4), p(i + 1, 16.4), [(i + 1) * 0.4, 5.09, 16.4], [i * 0.4, 5.09, 16.4]], copper)
    }
    for (const t of sides) {
      box(t * 2.4, 0.16, 11.1, 16.43, 5, 5.36, copper)
      box(t * 2.4, 0.16, 15.91, 16.09, 0, 5, iron)
      box(t * 1.85, 0.37, 11.14, 12, 2.58, 3.66, gold, 9)
    }
  }
}

function roof({ box }) {
  box(0, 41.53, -10.25, 10.25, 23.79, 23.91, slate)
  box(0, 32, -6, 6, 23.89, 25.33, 0x766863)
  box(0, 24, -3, 3, 25.32, 25.53, 0xbab2a3)
  for (const x of [-13.6, 0, 13.6])
    for (const s of sides) {
      const d = 6.54 * s
      box(x, 1.7, d - 0.86, d + 0.86, 23.87, 29.21, brick)
      box(x, 1.12, d - 0.9, d + 0.9, 25.4, 29.19, stone)
      box(x, 1.8, d - 0.56, d + 0.56, 25.41, 29.2, stone)
      box(x, 1.93, d - 0.98, d + 0.98, 29.2, 29.55, shade)
      box(x, 2.09, d - 1.05, d + 1.05, 29.55, 30.1, cream)
      box(x, 1.45, d - 0.73, d + 0.73, 30.1, 30.15, iron)
    }
}

function conservatory({ box, face }) {
  // Arced metal ribs carry up from the stone terrace to the crown.
  const x = 24.85,
    d = 10.91
  box(x, 7.1, 8.78, d, 2.4, 8.22, copper)
  const p = (i, r, y) => [x + Math.cos((i * Math.PI) / 14) * r, y, d + Math.sin((i * Math.PI) / 14) * r]
  for (let i = 0; i < 14; i++) {
    for (const [r, y, R, Y, col] of [
      [3.58, 2.4, 3.58, 3.1, stone],
      [3.6, 3.1, 3.6, 3.51, cream],
      [3.51, 3.51, 3.51, 8, glass],
      [3.7, 8, 3.7, 8.44, copper],
      [3.7, 8.44, 2.62, 9.94, 0xa1bab8],
      [2.62, 9.94, 0.23, 10.52, 0xc3d2ca],
    ]) {
      face([p(i, r, y), p(i + 1, r, y), p(i + 1, R, Y), p(i, R, Y)], col, 0.87 + i * 0.014)
      face(
        [p(i, r + 0.04, y), p(i + 0.12, r + 0.04, y), p(i + 0.12, R + 0.04, Y), p(i, R + 0.04, Y)],
        copper,
      )
    }
  }
  box(x, 0.56, d - 0.27, d + 0.28, 10.36, 10.91, gold)
}

// Variable-width green ropes between the groups of windows.
function ivy({ face }) {
  for (const x of [-14.1, -4.02, 4.02, 14.1]) {
    const z = Math.abs(x) > 10 ? 11.35 : 11.58
    function p(i, j) {
      const t = i * 1.28 + x + j * 0.36
      const w = Math.abs(x) > 10 ? 1.18 : 0.46
      return [
        x + 0.18 * Math.sin(t * 1.3) + j * w * (1 + 0.24 * Math.cos(t * 2.2)),
        3.35 + i * 0.74 + 0.09 * Math.sin(t),
        z + 0.11 * Math.sin(t) + (j === 0 ? 0.39 : 0),
      ]
    }
    for (let i = 0; i < 27; i++)
      for (const s of sides) {
        face([p(i, 0), p(i + 1, 0), p(i + 1, s), p(i, s)], i % 3 ? 0x466634 : 0x517637, s > 0 ? 0.85 : 1)
        face(
          [p(i, s), p(i + 1, 0), [x + s * (0.79 + 0.24 * Math.sin(i * 4)), 4 + i * 0.74, z + 0.42]],
          Math.sin(i * 33 + x) > 0 ? 0x60823b : 0x507330,
        )
      }
  }
}

function grounds(m) {
  const { box, face, turn } = m
  // Meet the cross-street path (v=2524.5) without leaving a ditch outside the gate.
  box(1.95, 53.1, -16.7, 46.48, -1.4, 0, 0xd6cabb, -2)
  // Stepped entrance at the west end of the south terrace.
  for (const [x, w] of [
    [-15.78, 2.42],
    [10.7, 35.74],
  ]) {
    box(x, w, 10, 15.19, 0, 2.23, shade)
    box(x, w, 9.86, 15.43, 2.23, 2.4, cream)
  }
  for (let i = 0; i < 15; i++) {
    const x = -12.39 + i * 0.36
    box(x, 0.36, 11.03, 15.34, 0, (i + 1) * 0.16, stone)
  }
  for (const [x, w] of [
    [-15.78, 2.42],
    [10.7, 35.74],
  ]) {
    box(x, w, 15, 15.33, 2.4, 3.29, stone)
    box(x, w + 0.12, 14.88, 15.47, 3.29, 3.43, cream)
  }
  // Central lawn and encircling pale walk. Taper beds at both ends.
  function oval(x, d, w, h, y, color) {
    const p = (i) => [x + w * Math.cos((i * Math.PI) / 18), y, d + h * Math.sin((i * Math.PI) / 18)]
    for (let i = 0; i < 36; i++) face([[x, y, d], p(i), p(i + 1)], color, 1, -1)
  }
  oval(1.8, 30.98, 24.8, 13.55, 0.02, 0xf1dcca)
  oval(1.8, 30.98, 22.8, 11.59, 0.04, 0x8ead53)
  for (let i = 0; i < 42; i++) {
    const x = -21.62 + i * 1.15
    const r = 0.7 + 0.37 * Math.sin(i * 4.4)
    const d = 43.55 + 0.68 * Math.cos(i)
    if (x < 0 || x > 7)
      turn(
        x,
        d,
        [
          [0, r],
          [r, r * 1.32, i % 2 ? 0x58763e : 0x49663b],
          [r * 1.68, 0, i % 3 ? 0x839545 : 0xa55d73],
        ],
        5,
      )
    if (i < 27)
      turn(
        -22.97,
        40 - i * 2,
        [
          [0, r],
          [r * 1.42, r, 0x3c6142],
          [r * 2.14, 0, 0x708c40],
        ],
        5,
      )
  }
  // Two small ornamental trees at the eastern edge of the lawn.
  for (const [x, d, h] of [
    [22.7, 37, 4.85],
    [24.5, 24.9, 3.7],
  ]) {
    box(x, 0.29, d - 0.15, d + 0.15, 0, h, 0x665244)
    for (const [a, b] of [
      [-1.4, 0],
      [1.1, -0.5],
      [0, 1.1],
    ]) {
      const y = h + a * 0.41
      turn(x + a, d + b, [
        [y - 1.1, 0.35],
        [y, 2.1, 0x48603a],
        [y + 1.7, 1.74, 0x729141],
        [y + 2.42, 0, 0x94a94c],
      ])
    }
  }
  // Red-orange cafe furniture under pale shallow parasols.
  for (const x of [1, 8, 15, 22]) {
    box(x, 0.07, 17.73, 17.8, 0, 2.77, iron)
    turn(
      x,
      17.77,
      [
        [2.65, 2.15],
        [3.19, 0, cream],
      ],
      8,
    )
    box(x, 1, 17.25, 18.25, 0.8, 0.9, stone)
    for (const s of sides) {
      box(x + s * 0.91, 0.58, 17.5, 18.08, 0, 0.49, 0xe35933)
      box(x + s * 1.14, 0.08, 17.5, 18.08, 0.49, 0.99, 0xf77949)
    }
  }
}

function railing(m, d, positions, gap, shared = false) {
  const { box, panel, face } = m
  for (let i = 0; i < positions.length; i++) {
    const x = positions[i],
      end = positions[i + 1]
    if (!(shared && i === 0)) {
      box(x, 0.94, d - 0.46, d + 0.46, -0.27, 2.39, stone)
      box(x, 1.13, d - 0.55, d + 0.55, 2.39, 2.57, cream)
      box(x, 0.9, d - 0.44, d + 0.44, 2.57, 2.81, shade)
      if (gap !== undefined && (i === gap || i === gap + 1)) urn(m, x, d, 2.81)
    }
    if (end === undefined || i === gap) continue
    const len = Math.abs(end - x) - 0.91,
      mid = (x + end) / 2
    box(mid, len, d - 0.19, d + 0.19, -0.31, 0.55, shade)
    box(mid, len, d - 0.26, d + 0.26, 0.55, 0.69, cream)
    for (const y of [0.84, 2.03, 2.25]) panel(mid, len, d + 0.04, y, y + 0.085, iron)
    const count = Math.round(len / 0.245)
    for (let j = 0; j < count; j++) {
      const u = mid + len * ((j + 0.5) / count - 0.5)
      panel(u, 0.052, d, 0.69, 2.41, iron)
      face(
        [
          [u - 0.074, 2.37, d + 0.012],
          [u + 0.074, 2.37, d + 0.012],
          [u, 2.61, d + 0.012],
        ],
        iron,
      )
      if (!(j % 3))
        face(
          [
            [u - 0.11, 2.16, d + 0.016],
            [u, 2.05, d + 0.016],
            [u + 0.11, 2.16, d + 0.016],
            [u, 2.28, d + 0.016],
          ],
          iron,
        )
    }
  }
}

function banner({ panel, face }, x, d) {
  // Condensed, stacked capitals on a pair of contrasting fence banners.
  const glyphs = {
    C: '36060030',
    O: '0006363000',
    P: '0006363303',
    E: '36060030 0333',
    R: '0006363303 1330',
    H: '0006 0333 3036',
    W: '06003036 1410',
    I: '1610',
    T: '0636 1610',
  }
  panel(x, 3.44, d, 0.72, 2.65, 0xc63932)
  for (const [word, y] of [
    ['COOPER', 1.77],
    ['HEWITT', 0.92],
  ]) {
    let left = x - 1.47
    for (const ch of word) {
      for (const path of glyphs[ch].split(' '))
        for (let i = 2; i < path.length; i += 2) {
          const a = left + Number(path[i - 2]) * 0.11,
            b = y + Number(path[i - 1]) * 0.11
          const u = left + Number(path[i]) * 0.11,
            v = y + Number(path[i + 1]) * 0.11
          if (a !== u && b !== v)
            face(
              [
                [a - 0.051, b, d + 0.035],
                [a + 0.051, b, d + 0.035],
                [u + 0.051, v, d + 0.035],
                [u - 0.051, v, d + 0.035],
              ],
              cream,
            )
          else
            panel(
              (a + u) / 2,
              Math.abs(u - a) + 0.085,
              d + 0.035,
              Math.min(b, v) - 0.043,
              Math.max(b, v) + 0.043,
              cream,
            )
        }
      left += 0.51
    }
  }
}

export function carnegie() {
  const batch = new Batch()
  const garden = frame(batch, 1, 0, 1),
    west = frame(batch, 0, 1, 0.92),
    north = frame(batch, -1, 0, 0.86)
  elevation(garden, false)
  elevation(west, true)
  elevation(north, false, true)
  ivy(garden)
  grounds(garden)
  railing(west, 24, [-16.55, -8, 0, 8, 16, 24, 32, 39, 45])
  railing(garden, 45, [-24, -15, -7, 1, 6, 13, 20, 27], 3, true)
  railing(north, 16.55, [24, 13, 3, -3, -12, -21], 2, true)
  banner(west, -4, 24.12)
  banner(west, 12, 24.12)
  roof(garden)
  conservatory(garden)
  return batch.pack()
}
