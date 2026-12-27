import { TILE } from './geo.js'
import { Batch } from './tiles.js'

// Footprints: OpenStreetMap contributors (ODbL), OpenFreeMap 14/4823/6160.
// These two adjacent squares have different axes. Work in metres, facing
// out towards Fulton, then turn the frame for each successive elevation.
const ground = -0.68,
  graphite = 0x383d45,
  slate = 0x596573,
  silver = 0xcedbe0,
  steel = 0x8fa4ad,
  warm = 0xffdfa6

function frame(m, [i, j, dx, dz], side = 0) {
  const angle = Math.atan2(dz, dx) + (side * Math.PI) / 2,
    c = Math.cos(angle),
    s = Math.sin(angle),
    x0 = ((i - 4096) * TILE) / 4096,
    z0 = (j * TILE) / 4096
  function point([x, y, d], color, light, kind) {
    return m.vertex(x0 + c * x - s * d, y, z0 + s * x + c * d, color, light, kind)
  }
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map((p) => point(p, color, light, kind))
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  function wall(a, b, d, lo, hi, color, light, kind) {
    face(
      [
        [a, lo, d],
        [b, lo, d],
        [b, hi, d],
        [a, hi, d],
      ],
      color,
      light,
      kind,
    )
  }
  function flat(a, b, u, v, y, color, light, kind) {
    face(
      [
        [a, y, u],
        [b, y, u],
        [b, y, v],
        [a, y, v],
      ],
      color,
      light,
      kind,
    )
  }
  function box(a, b, u, v, lo, hi, color) {
    flat(a, b, u, v, hi, color)
    wall(a, b, u, lo, hi, color, 0.74)
    wall(a, b, v, lo, hi, color, 0.92)
    for (const x of [a, b])
      face(
        [
          [x, lo, u],
          [x, lo, v],
          [x, hi, v],
          [x, hi, u],
        ],
        color,
        x === a ? 1.03 : 0.69,
      )
  }
  return { point, face, wall, flat, box }
}

// https://rex-ny.com/project/perelman-wtc/ — glass-laminated stone, dark
// granite plinth, recessed lobby. Simulate transmitted light with kind 9,
// not alpha blending. Approximate 5' x 3' panels fitted to the tile ring.
const arts = [2532.75, 328.5, 102.5, 26],
  sill = 5.9,
  landing = 5.72,
  edge = 23.6

function marble(m, side) {
  const { point, wall } = frame(m, arts, side),
    w = side % 2 ? edge : 24,
    d = side % 2 ? 24 : edge
  wall(-w, w, d - 0.035, sill, 42, 0x99897b)
  // Reflect a quadrant in both axes. The diagonal shared by the two
  // triangles of each pane is a mineral vein, alternating across joints.
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 38; j++) {
      const a = Math.min(i, 31 - i),
        b = Math.min(j, 37 - j),
        swirl = Math.sin(1.7 * a + 0.3 * b) * Math.cos(1.3 * b - 0.2 * a),
        shade = [0, 10, 28, 18][side] + Math.round(11 * swirl),
        vein = (swirl > 0 ? 0xb4997c : 0xc7ab89) - shade * 0x010101,
        ivory = 0xffefd6 - Math.max(0, shade) * 0x010101
      const corner = (u, v, color) =>
        point(
          [
            ((i + u) / 16 - 1) * w + (u ? -0.019 : 0.019),
            sill + ((j + v) / 38) * (42 - sill) + (v ? -0.017 : 0.017),
            d,
          ],
          color,
          1,
          9,
        )
      const flip = ((a >> 1) + (b >> 1) + (i < 16) + (j < 19)) % 2
      m.quad(
        corner(flip, 0, vein),
        corner(1 - flip, 0, ivory),
        corner(1 - flip, 1, vein),
        corner(flip, 1, ivory),
      )
    }
  }
}

function stair({ face, flat, wall }) {
  // The stair climbs obliquely toward the lobby, between two sloping
  // granite cheeks. Split at the intermediate landing (34 risers).
  const step = (x, i, y = 0) => [
    x + i * 0.1,
    ground + i * (6.4 / 34) + y,
    edge - i * 0.33 - (i > 17 ? 1.5 : 0),
  ]
  const left = -20.8,
    right = -11.2
  for (let i = 0; i < 34; i++) {
    const a = step(left, i),
      b = step(right, i),
      c = step(right, i + 1),
      d = step(left, i + 1)
    wall(a[0], b[0], a[2], a[1], c[1], 0x86898a)
    wall(a[0], b[0], a[2] + 0.007, c[1] - 0.035, c[1], 0x928b79, 1, 9)
    face([[a[0], c[1], a[2]], [b[0], c[1], b[2]], c, d], i === 17 ? silver : 0xd0ccc0)
  }
  for (let x = left; x < right + 0.1; x += 2.4) {
    for (const [i, j] of [
      [0, 17],
      [17, 18],
      [18, 34],
    ]) {
      face([step(x, i, 0.91), step(x, j, 0.91), step(x, j, 1), step(x, i, 1)], silver)
      face(
        [step(x - 0.045, i, 1), step(x - 0.045, j, 1), step(x + 0.045, j, 1), step(x + 0.045, i, 1)],
        warm,
        1,
        9,
      )
    }
    for (const i of [0, 5, 10, 15, 18, 23, 28, 34])
      face(
        [step(x - 0.04, i), step(x + 0.04, i), step(x + 0.04, i, 0.98), step(x - 0.04, i, 0.98)],
        silver,
        1,
        9,
      )
  }
  const top = 10.88
  flat(-17.4, -7.8, 8, top, landing, 0xc4c1b8)
  wall(-17.4, -7.8, 8, landing, 9.4, 0x567381, 1, 9)
  for (let i = 0; i <= 8; i++) {
    const x = -17.4 + i * 1.2
    wall(x - 0.05, x + 0.05, 8.05, landing, 9.4, silver)
    if (i < 8) wall(x + 0.06, x + 1.14, 8.05, 8.3, 8.54, warm, 1, 9)
  }
  // The marble continues above a cut-out in the soffit. Do not put a
  // horizontal face across the steps below the walker's ceiling cut.
  flat(-24, 24, 8, edge, 9.4, graphite)
  flat(-24, 24, 19, edge, sill, 0x484747)
  for (const x of [-16, -14, -12, -10]) flat(x, x + 0.12, 8, 19, 9.35, warm, 1, 9)
  for (const [x, end] of [
    [left, -24],
    [right, 24],
  ]) {
    const a = step(x, 0),
      b = step(x, 34),
      p = [end, ground, edge],
      q = [end, landing, edge]
    face([a, p, q], graphite)
    // Match the flight and landing edges rather than cutting across them.
    for (const [i, j] of [
      [0, 17],
      [17, 18],
      [18, 34],
    ])
      face([step(x, i), step(x, j), q], x === left ? slate : 0x92847a)
    for (let i = 0; i < 34; i++) {
      const p = step(x, i),
        r = step(x, i + 1)
      face([p, [p[0], r[1], p[2]], r], slate)
    }
    face([b, q, [end, landing, 8], [b[0], landing, 8]], graphite)
    face([[b[0], landing, 8], b, [b[0], 9.4, top], [b[0], 9.4, 8]], slate)
  }
}

// A narrow inscription on the Fulton triangle. Strokes join points on
// a 3 by 5 grid numbered left to right, starting at the baseline.
function lettering({ face }) {
  const letters = {
    A: '0d2 68',
    C: 'ec02',
    E: 'ec02 68',
    F: 'ec0 68',
    G: 'ec0287',
    I: 'd1',
    L: 'c02',
    M: '0c7e2',
    N: '0c2e',
    O: '0ce20',
    P: '0ce86',
    R: '0ce86 72',
    S: 'ec6820',
    T: 'ce d1',
  }
  // Joints stop at the diagonal cut beneath the sloping steel cheek.
  const top = (x) => ground + ((x + 11.2) / 35.2) * (landing - ground)
  for (let x = -10; x < 24; x += 2) {
    face(
      [
        [x, ground, edge + 0.013],
        [x + 0.026, ground, edge + 0.013],
        [x + 0.026, top(x), edge + 0.013],
        [x, top(x), edge + 0.013],
      ],
      0x272c31,
    )
  }
  for (let j = 1; j < 6; j++) {
    const a = -11.2 + (j * 35.2) / 6
    face(
      [
        [a, top(a), edge + 0.014],
        [24, top(a), edge + 0.014],
        [24, top(a) - 0.024, edge + 0.014],
        [a, top(a) - 0.024, edge + 0.014],
      ],
      0x272c31,
    )
  }
  let x = 11.5
  for (const ch of 'PERELMAN PERFORMING ARTS CENTER') {
    for (const path of (letters[ch] || '').split(' ')) {
      for (let i = 1; i < path.length; i++) {
        const a = parseInt(path[i - 1], 16),
          b = parseInt(path[i], 16)
        const p = (n, k) => [
          x + (n % 3) * 0.106 + k * dx,
          2.69 + Math.floor(n / 3) * 0.116 + k * dy,
          edge + 0.028,
        ]
        const angle = Math.atan2(Math.floor(b / 3) - Math.floor(a / 3), (b % 3) - (a % 3))
        const dx = -Math.sin(angle) * 0.021,
          dy = Math.cos(angle) * 0.021
        face([p(a, 1), p(a, -1), p(b, -1), p(b, 1)], silver, 1, 9)
      }
    }
    x += 0.34
  }
}

export function pac() {
  const m = new Batch(),
    f = frame(m, arts),
    { wall, box, flat } = f
  for (let i = 0; i < 4; i++) {
    marble(m, i)
    if (i === 0) continue
    const d = i === 2 ? edge : 24,
      w = i === 2 ? 24 : edge
    frame(m, arts, i).wall(-w, w, d, ground, sill, graphite, 1.19 - 0.12 * i)
  }
  flat(-24, 24, -edge, edge, 41.96, 0xeae8e3)
  for (const x of [-21, 18]) {
    box(x, x + 3, -21, 21, 41.95, 42.16, steel)
    for (let i = -20; i <= 20; i++) flat(x, x + 3, i, i + 0.14, 42.17, slate)
  }
  box(18, 21, -21, -17, 42.16, 43.4, silver)
  // The concealed top is below the lobby threshold by more than a
  // walker's step down. It blocks entry from both the stair and street.
  flat(-24, 24, -edge, 8, 5.14, graphite)
  wall(-24, 24, 8, ground, landing, graphite)
  stair(f)
  lettering(f)
  // Two public information kiosks on the apron, OFM POIs 113015758251/241.
  const pavement = ground + 0.015
  f.face(
    [
      [-28, pavement, -24],
      [30, pavement, -24],
      [30, pavement, 42],
      [-28, pavement, 27],
    ],
    0xd2cec7,
  )
  for (let i = 0; i < 18; i++) {
    const x = -8 + i * 2.18,
      d = 33 + x * 0.257
    box(x - 0.14, x + 0.14, d - 0.14, d + 0.14, ground, 0.33, silver)
  }
  for (const [x, d] of [
    [3, 29.82],
    [12.13, 32.64],
  ]) {
    box(x - 0.57, x + 0.57, d - 0.23, d + 0.23, ground, 1.68, graphite)
    wall(x - 0.44, x + 0.44, d + 0.24, 0.23, 1.39, 0x517081, 1, 9)
    wall(x - 0.34, x + 0.34, d + 0.25, 1.26, 1.3, warm, 1, 9)
  }
  return m.pack()
}

// https://www.som.com/projects/one-world-trade-center/ — relief only.
// The tile owns the pedestal, tapered tradeCenter(), rings and spire.
const tower = [2365.5, 235.25, 129, 66.5],
  front = 33.1,
  portal = 17.62,
  podium = 56

function entrance({ wall, box, flat }, span) {
  wall(-span, span, front, ground, portal, 0x4d7181)
  // Reflected sky at the top of the cable net; bright lobby down low.
  wall(-span, span, 33.13, 10.6, portal, 0x7193a8, 1, 9)
  for (let x = -span; x <= span; x += 2) {
    wall(x - 0.05, x + 0.05, 33.21, ground, portal, silver)
    if (x < span) {
      wall(x + 0.1, x + 1.9, 33.14, 2.68, 3.14, warm, 1, 9)
      wall(x + 0.96, x + 1.04, 33.18, ground, 2.6, steel)
      for (const h of [x + 0.82, x + 1.18]) wall(h - 0.035, h + 0.035, 33.22, 0.15, 0.92, silver)
      wall(x + 0.06, x + 1.94, 33.16, ground, ground + 0.16, steel)
      wall(x + 0.12, x + 1.88, 33.14, 4.4, 6.82, 0x77909c, 1, 9)
    }
  }
  for (let y = 2.6; y < portal; y += 2) wall(-span, span, 33.22, y - 0.05, y + 0.05, silver)
  for (const x of [-span, span]) box(x - 0.35, x + 0.35, 33.08, 33.95, ground, portal, silver)
  box(-span - 0.35, span + 0.35, 33.08, 33.95, portal, portal + 0.48, silver)
  flat(-span + 0.35, span - 0.35, 33.11, 33.95, portal, slate)
  // Cantilevered glass over the doors. Keep a separate underside so
  // the canopy reads when approaching on foot from the memorial.
  box(-span, span, 33.12, 36.88, 3.62, 3.88, steel)
  flat(-span, span, 33.13, 36.88, 3.62, 0x89adbc)
  wall(-span, span, 36.9, 3.72, 3.8, silver, 1, 9)
  for (let x = -span + 1; x < span; x += 2) flat(x - 0.07, x + 0.07, 33.24, 36.84, 3.59, warm, 1, 9)
}

function fins(f, side) {
  const { wall, flat, face } = f,
    span = side % 2 ? 12 : 16
  wall(-front, -span, front, ground, portal, 0x677c82)
  wall(span, front, front, ground, portal, 0x677c82)
  wall(-front, front, front, portal, podium, 0x6b828f)
  face(
    [
      [-front, podium, front],
      [front, podium, front],
      [front - 3, podium, front - 3],
      [3 - front, podium, front - 3],
    ],
    steel,
  )
  // Group each two stories into one rank of fins. Turn each blade by
  // a different angle; interleave exposed horizontal steel slats.
  const pitch = front / 40
  for (let j = 0; j < 7; j++) {
    const lo = ground + (j * (podium - ground)) / 7,
      hi = ground + ((j + 1) * (podium - ground)) / 7
    for (let i = -40; i < 40; i++) {
      const a = pitch * i,
        open = 0.5 + 0.5 * Math.cos(i * 0.2 + j * 1.4),
        b = a + 0.76 - open * 0.52,
        d = front + 0.2 + open * 0.6,
        bottom = Math.abs(a + pitch / 2) <= span + 0.15 ? Math.max(lo, portal + 0.48) : lo
      if (bottom >= hi) continue
      face(
        [
          [a, bottom, front],
          [b, bottom, d],
          [b, hi - 0.06, d],
          [a, hi - 0.06, front],
        ],
        j % 2 ? 0xc3d6db : 0xb1cbd4,
        1.06 - open * 0.31,
        i % 6 === 0 ? 9 : 0,
      )
    }
    for (let y = lo + 0.38; y < hi; y += 0.86) {
      const gap = y < portal ? span : 0
      if (gap) wall(-front, -gap, 33.16, y, y + 0.14, steel)
      wall(gap || -front, front, 33.16, y, y + 0.14, silver)
    }
  }
  entrance(f, span)
}

function crown({ face, wall, box }) {
  // The two long arrises per face follow the existing eight triangles.
  // Allow for the OFM vertices being rounded to the nearest tile unit.
  for (const sign of [-1, 1]) {
    const x = sign * 31.25
    face(
      [
        [x, podium, 33.11],
        [x - sign * 0.8, podium, 33.11],
        [-sign * 0.3, 417, 33.01],
        [sign * 0.5, 417, 33.01],
      ],
      silver,
    )
  }
  // Slender stays to the upper mast and red aircraft markers around
  // the communication rings. The ring stack and mast stay tile-owned.
  for (const sign of [-1, 1]) {
    const a = sign * 8
    face(
      [
        [a - 0.09, 432, 19],
        [a + 0.09, 432, 19],
        [0.95 * sign + 0.09, 507, 2.8],
        [0.95 * sign - 0.09, 507, 2.8],
      ],
      steel,
    )
  }
  for (const y of [420, 426, 431.85]) wall(-0.48, 0.48, 22.58, y - 0.31, y, 0xff604a, 1, 9)
  for (const y of [456, 478, 507, 528]) box(-3, 3, 2.38, 3.25, y, y + 0.48, silver)
  wall(-1.95, 1.95, 3.08, 536.7, 541, warm, 1, 9)
}

function apron({ flat, box, face }) {
  flat(-37, 47, -39, 36.8, ground + 0.01, 0xbebcba)
  // Beds west of the observatory and on the east plaza (OFM garden
  // POIs 4985972972 and 11244996842). Leave a break opposite the doors.
  function bed(x, d, length, width, count) {
    box(x - length / 2, x + length / 2, d - width / 2, d + width / 2, ground, -0.21, 0x949797)
    flat(
      x - length / 2 + 0.24,
      x + length / 2 - 0.24,
      d - width / 2 + 0.24,
      d + width / 2 - 0.24,
      -0.19,
      0x62804a,
    )
    for (let i = 0; i < count; i++) {
      const a = x + length * ((i + 0.5) / count - 0.5),
        z = d + width * ((i + 0.5) / count - 0.5)
      box(a - 0.15, a + 0.15, z - 0.15, z + 0.15, -0.19, 4.8, 0x6f6355)
      function limb(j, y, r) {
        const t = i + (j * Math.PI) / 3
        return [a + Math.cos(t) * r, y + 0.38 * Math.cos(i + (j % 6) * 2), z + Math.sin(t) * r]
      }
      for (let j = 0; j < 6; j++) {
        const p = limb(j, 3.9, 2.15),
          q = limb(j + 1, 3.9, 2.15),
          r = limb(j + 1, 6.1, 2.28),
          s = limb(j, 6.1, 2.28)
        face([p, q, r, s], i % 2 ? 0x729a49 : 0x628842, 1 - j * 0.04)
        face([[a, 2.3, z], p, q], 0x4e773b, 0.8 + j * 0.04)
        face([[a, 7.5 + Math.sin(i) * 0.54, z], s, r], i % 2 ? 0x82a852 : 0x729645, 1 - j * 0.04)
      }
    }
  }
  bed(40.79, 29.25, 7.7, 3.1, 2)
  bed(-41.2, 18.7, 4.5, 18.2, 4)
  bed(-49.4, -19.5, 5, 25, 6)
}

export function oneWTC() {
  const m = new Batch()
  for (let i = 0; i < 4; i++) {
    const f = frame(m, tower, i)
    fins(f, i)
    crown(f)
    if (i === 0) apron(f)
  }
  return m.pack()
}
