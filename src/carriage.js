import earcut from 'earcut'
import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb45640,
  stone = 0xd5a994,
  sill = 0xbb8770,
  iron = 0x272628,
  slate = 0x55575e,
  grade = -0.68

// x, sill, spring, half-span, rise, stone width. The depressed arches
// over the carriage opening and attic window are not semicircles.
function opening(x, y, spring, r, rise, trim, type, lit = false) {
  // Between paired openings the narrow spring stones share a pier.
  const border = type === 'grille' || type === 'sash' ? 0.094 : trim
  function arc(extra) {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i * Math.PI) / 14
      return [x - (r + (extra ? border : 0)) * Math.cos(a), spring + (rise + extra) * Math.sin(a)]
    })
  }
  const rim = arc(0)
  const hole = [[x - r, y], ...rim, [x + r, y]]
  return { x, y, spring, r, trim: border, type, lit, rim, hole, hood: arc(trim) }
}

const lights = [
  opening(0.98, 0.04, 2.25, 0.52, 0.55, 0.38, 'entry'),
  ...[2.45, 3.39, 5.16, 6.08].map((x) => opening(x, 1.22, 2.22, 0.36, 0.36, 0.19, 'grille', x < 4)),
  opening(8.13, 0.04, 2.05, 1.08, 0.54, 0.28, 'drive'),
  ...[1.62, 2.56, 3.48, 6.18, 7.13, 8.05].map((x, i) =>
    opening(x, 4.6, 5.52, 0.36, 0.37, 0.2, 'sash', i === 2 || i === 4),
  ),
  opening(4.79, 6.89, 7.85, 0.34, 0.21, 0.18, 'sash'),
]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face(
    [
      [l, y, z],
      [r, y, z],
      [r, h, z],
      [l, h, z],
    ],
    color,
    kind,
  )
}

function wall(f, outline, bays, light) {
  const pts = [...outline]
  const starts = bays.map(({ hole }) => {
    const offset = pts.length
    pts.push(...hole)
    return offset
  })
  const idx = earcut(pts.flat(), starts)
  for (let i = 0; i < idx.length; i += 3) {
    f.face(
      idx.slice(i, i + 3).map((j) => [...pts[j], 0]),
      brick,
      0,
      light,
    )
  }
  for (const bay of bays) reveal(f, bay)
}

// Clip bed joints to the actual holes. Pick out some staggered headers
// without paying for a polygon for every individual brick.
function joints(f, outline, bays, tint = 0xc87558, stride = 0.88) {
  const loops = [outline, ...bays.map((b) => b.hole)]
  for (let i = 0; i < 120; i++) {
    const y = 0.48 + 0.078 * i
    const cuts = []
    for (const loop of loops) {
      let [a, b] = loop.at(-1)
      for (const [x, h] of loop) {
        if (b > y !== h > y) cuts.push(a + ((x - a) * (y - b)) / (h - b))
        a = x
        b = h
      }
    }
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j],
        r = cuts[j + 1]
      if (r - l < 0.02) continue
      panel(f, l, y - 0.005, r, y + 0.005, 0.009, tint)
      for (let x = 0.11 * ((i * 7) % 8); x < r - 0.09; x += stride) {
        if (x > l + 0.09) panel(f, x, y - 0.073, x + 0.01, y - 0.005, 0.009, tint)
      }
    }
  }
}

function reveal(f, bay) {
  const { x, y, spring, r, trim, type, lit, rim, hood, hole } = bay
  const l = x - r,
    right = x + r
  const entry = type === 'entry',
    drive = type === 'drive'
  const z = entry ? -0.63 : drive ? -0.23 : -0.16
  const at = (p, d) => [...p, d]
  // The barrel and both jambs run all the way back to the joinery.
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i],
      b = hole[(i + 1) % hole.length]
    const base = i === hole.length - 1
    f.face(
      [at(a, z), at(b, z), at(b, 0.065), at(a, 0.065)],
      base ? sill : brick,
      0,
      base ? 0.88 : 0.52,
    )
  }
  for (let i = 0; i < rim.length - 1; i++) {
    const a = hood[i],
      b = hood[i + 1]
    const tint = [stone, 0xd9ad96, 0xc99583][Math.floor(i / 2) % 3]
    f.face(
      [rim[i], rim[i + 1], b, a].map((p) => at(p, 0.065)),
      tint,
    )
    f.face([at(a, 0), at(b, 0), at(b, 0.065), at(a, 0.065)], tint, 0, 0.85)
  }
  for (const a of [l - trim, right]) {
    f.box(a, entry ? 0 : spring - 0.19, -0.01, a + trim, spring, 0.065, stone)
    if (entry)
      for (let h = 0.4; h < spring; h += 0.42) panel(f, a, h, a + trim, h + 0.013, 0.07, sill)
  }
  const kind = entry || drive ? 0 : lit ? 9.25 : 9.375
  const glass = entry || drive ? 0x252125 : lit ? 0xb99e73 : 0x73858e
  panel(f, l, y, right, spring, z, glass, kind)
  for (let i = 0; i < rim.length - 1; i++) {
    f.face([[x, spring, z], at(rim[i], z), at(rim[i + 1], z)], glass, kind)
  }
  for (const a of [l, right - 0.05]) f.box(a, y, z - 0.01, a + 0.05, spring, z + 0.045, iron)
  if (entry || drive) {
    const top = entry ? spring : spring + 0.02
    const nx = entry ? 2 : 4,
      ny = entry ? 3 : 5
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const w = (2 * r - 0.12) / nx,
          h = (top - y) / ny
        const a = l + 0.06 + i * w,
          b = y + j * h
        f.box(a + 0.025, b + 0.024, z - 0.01, a + w - 0.025, b + h - 0.024, z + 0.035, 0x363335)
      }
    if (entry) {
      f.box(right - 0.22, 0.96, z, right - 0.17, 1.09, z + 0.1, 0xb19a78)
      for (let i = 2; i < 14; i += 2) {
        const [a, h] = rim[i]
        f.box(a - 0.012, spring, -0.12, a + 0.012, h, -0.095, iron)
      }
    }
    return
  }
  const inset = rim.map(([a, h]) => [x + (a - x) * 0.86, spring + (h - spring) * 0.86])
  for (let i = 0; i < rim.length - 1; i++) {
    const frame = [rim[i], rim[i + 1], inset[i + 1], inset[i]]
    f.face(
      frame.map((p) => at(p, z + 0.045)),
      iron,
    )
  }
  const mid = (y + spring) / 2
  f.box(l, mid - 0.032, z - 0.01, right, mid + 0.032, z + 0.055, iron)
  if (type === 'grille') {
    for (let i = 1; i < 8; i++) {
      const a = l + (i * r) / 4
      f.box(a - 0.012, y, -0.02, a + 0.012, spring, 0.015, iron)
    }
    for (const h of [mid, mid + 0.13]) f.box(l, h, -0.01, right, h + 0.03, 0.035, iron)
    for (const a of [x - 0.18, x, x + 0.18]) {
      const h = mid + 0.08
      f.face(
        [
          [a - 0.05, h, 0.041],
          [a, h + 0.06, 0.041],
          [a + 0.05, h, 0.041],
          [a, h - 0.06, 0.041],
        ],
        iron,
      )
    }
  }
}

// Two gates separated by a narrow planted bed. Depth is an estimate;
// leave the outer pavement free and carry the rail back to the door.
function court({ box, face }) {
  box(1.94, 0, 0.22, 6.79, 0.14, 1.35, stone)
  for (const x of [0.23, 1.9, 6.85, 9.52]) {
    box(x, 0, 1.31, x + 0.072, 1.25, 1.39, iron)
    box(x - 0.02, 1.19, 1.29, x + 0.096, 1.24, 1.41, iron)
    for (const h of [0.18, 1.04]) box(x, h, 0, x + 0.034, h + 0.041, 1.34, iron)
    for (let j = 1; j <= 10; j++) box(x, 0.03, 0.12 * j, x + 0.02, 1.081, 0.12 * j + 0.02, iron)
  }
  for (const h of [0.16, 1.03]) box(0.23, h, 1.327, 9.54, h + 0.043, 1.372, iron)
  for (let i = 0; i < 69; i++) {
    const x = 0.32 + i * 0.134
    box(x, 0.13, 1.334, x + 0.022, 1.108, 1.361, iron)
  }
  for (let i = 0; i < 8; i++) {
    const x = 2.34 + i * 0.57,
      height = 0.74 + 0.1 * Math.cos(i * 7.44)
    const p = (j, r, h) => [
      x + r * Math.sin((j * Math.PI) / 4),
      h,
      0.77 + r * Math.cos((j * Math.PI) / 4),
    ]
    for (let j = 0; j < 8; j++) {
      face(
        [p(j, 0.34, 0.12), p(j + 1, 0.34, 0.12), p(j + 1, 0.38, height), p(j, 0.38, height)],
        0x39462c,
        0,
        0.83,
      )
      face([p(j, 0.38, height), p(j + 1, 0.38, height), p(j, 0, height + 0.24)], 0x536337)
    }
  }
}

function trimFront(f) {
  const { length: w, box } = f
  for (const [l, r, h] of [
    [1.9, 3.94, 1.22],
    [4.7, 6.56, 1.22],
    [1.08, 4, 4.6],
    [5.65, 8.58, 4.6],
    [4.29, 5.29, 6.89],
  ]) {
    box(l + 0.06, h - 0.16, -0.01, r - 0.06, h - 0.09, 0.092, sill)
    box(l, h - 0.09, -0.01, r, h, 0.16, stone)
  }
  box(1.9, 0, -0.01, 7.05, 0.46, 0.04, sill)
  for (let i = 0; i < 11; i++) {
    const x = 1.91 + i * 0.466
    panel(f, x, 0.01, x + 0.45, 0.45, 0.049, stone)
  }
  box(0, 3.57, -0.01, w, 3.71, 0.069, 0x7d4635)
  box(0, 3.71, -0.01, w, 3.83, 0.105, sill)
  box(0, 3.83, -0.01, w, 3.91, 0.177, stone)
  box(0.01, 0.3, 0, 0.085, 6.5, 0.103, 0x40363a)
  box(0.01, 0.26, 0.082, 0.086, 0.35, 0.23, iron)
  lettering(f, '123', 0.27, 1.67, 0.08, 0.23, 0.123, iron, 1, 0)
  for (const x of [1.97, 6.79]) {
    box(x - 0.038, 1.38, 0, x + 0.038, 1.86, 0.15, iron)
    box(x - 0.102, 1.43, 0.133, x + 0.102, 1.78, 0.259, 0xffc679, 9)
    for (const a of [x - 0.109, x + 0.087]) box(a, 1.43, 0.114, a + 0.022, 1.78, 0.276, iron)
    for (const y of [1.37, 1.78]) box(x - 0.135, y, 0.088, x + 0.135, y + 0.06, 0.29, iron)
    box(x - 0.051, 1.84, 0.13, x + 0.051, 1.92, 0.23, iron)
  }
}

function gable(f, edge, ridge, ridgeRight) {
  // Carry each fascia section round the two re-entrant corners. The
  // central rake is in front of, not painted on, the main pitch.
  const profile = [
    [-0.04, -0.4],
    [0.09, -0.4],
    [0.09, -0.32],
    [0.18, -0.32],
    [0.18, -0.21],
    [0.3, -0.21],
    [0.3, 0],
    [0, 0],
  ]
  const section = ([x, y]) => profile.map(([z, h]) => [x, y + h, z])
  for (let i = 1; i < edge.length; i++) {
    const a = section(edge[i - 1]),
      b = section(edge[i])
    for (let j = 1; j < a.length; j++) {
      f.face([a[j - 1], b[j - 1], b[j], a[j]], j % 2 ? iron : 0x4a4447)
    }
  }
  for (const p of [edge[0], edge.at(-1)]) {
    const [x, y] = p
    const ends = [...profile, [-0.04, 0]]
    const ids = earcut(ends.flat())
    for (let i = 0; i < ids.length; i += 3) {
      const cap = ids.slice(i, i + 3).map((k) => [x, y + ends[k][1], ends[k][0]])
      f.face(cap, iron)
    }
  }
  const apex = [...edge[2], 0]
  for (const i of [0, 4]) {
    const foot = [...edge[i === 0 ? 1 : 3], 0]
    const peak = [apex[0], apex[1], ridge[2]]
    const lines = (t, a, b) => a.map((q, j) => q + (b[j] - q) * t)
    f.face([foot, peak, apex], slate, 0, i === 0 ? 0.86 : 1.1)
    // Slate courses terminate at the diagonal valleys.
    const eave = [...edge[i], 0],
      back = i === 0 ? ridge : ridgeRight
    const strip = (t) => [lines(t, eave, back), lines(t, foot, peak)]
    for (let j = 0; j < 21; j++) {
      const low = strip(j / 21),
        high = strip((j + 0.87) / 21)
      const count = 8 + Math.round(j * 0.4)
      for (let n = 0; n < count; n++) {
        const t = n / count,
          s = (n + 1) / count
        const tile = [lines(t, ...low), lines(s, ...low), lines(s, ...high), lines(t, ...high)]
        f.face(tile, [0x626569, 0x676971, 0x6b7075, 0x616468, 0x707477][(n * 3 + j * 2) % 5])
      }
      f.face([...high, ...strip((j + 1) / 21).reverse()], slate)
    }
  }
}

export function draw(m, { ring, fit }) {
  const [a, b, , , , g] = ring
  const f = rowFrame(m, a, b, grade)
  const w = f.length,
    unit = TILE / 4096
  const u = ((b[0] - a[0]) * unit) / w,
    v = ((b[1] - a[1]) * unit) / w
  // Plan coordinates (x, depth) in the frame of the surveyed street wall.
  const [, B, C, D, E, F] = ring.map(([i, j]) => {
    const x = (i - a[0]) * unit,
      z = (j - a[1]) * unit
    return [x * u + z * v, x * v - z * u]
  })
  const west = (d) => [(F[0] * d) / F[1], d]
  const east = (d) => [w + ((C[0] - w) * d) / C[1], d]
  const at = ([x, d], y) => [x, y, -d]
  const roof = (corners, y) =>
    f.face(
      corners.map((p) => at(p, y)),
      0x89807b,
      5,
    )
  function side(l, r, y, h, bottom = -0.6) {
    f.face([at(l, bottom), at(r, bottom), at(r, h), at(l, y)], brick, 0, 0.78)
  }
  const hi = fit.upper.height,
    mid = fit.middle.height,
    low = fit.rear.height
  const eave = 6.8,
    ridge = 1.32
  const edge = [
    [0, eave],
    [2.32, eave],
    [4.84, hi],
    [7.36, eave],
    [w, eave],
  ]
  const outline = [[0, -0.6], ...edge, [w, -0.6]]
  wall(f, outline, lights, 1)
  joints(f, outline, lights)
  trimFront(f)
  court(f)
  gable(f, edge, at(west(ridge), hi), at(east(ridge), hi))

  const L = west(5.3),
    R = east(5.3),
    out = west(7.5)
  const P = [1.55, 5.3],
    Q = [1.55, 7.5],
    foot = west(D[1])
  roof([west(ridge), east(ridge), R, L], hi)
  roof([L, P, Q, out], hi)
  side(R, P, hi, hi, mid)
  side(P, Q, hi, hi, mid)
  side(Q, out, hi, hi, mid)
  roof([Q, P, R], mid)
  roof([Q, R, C, D], mid)
  roof([Q, D, foot, out], mid)
  side(B, east(ridge), eave, hi)
  side(east(ridge), R, hi, hi)
  side(R, C, mid, mid)
  side(C, D, mid, mid)
  side(D, foot, mid, mid, low)
  roof([foot, D, E, F], low)
  side(D, E, low, low)
  side(E, F, low, low)

  // Short returns at the roof breaks. Coping remains inside the outline.
  for (const [start, end, y] of [
    [R, P, hi],
    [Q, out, hi],
    [C, D, mid],
    [D, foot, mid],
    [E, F, low],
  ]) {
    const raised = (p) => at(p, y + 0.1)
    const inside = ([x, d]) => [x, d - 0.13]
    const l = inside(start),
      r = inside(end)
    f.face([at(start, y), at(end, y), raised(end), raised(start)], sill)
    f.face([raised(start), raised(end), raised(r), raised(l)], stone)
    f.face([raised(l), raised(r), at(r, y), at(l, y)], sill)
    for (const [p, q] of [
      [start, l],
      [end, r],
    ]) {
      if (p === D) continue
      f.face([at(p, y), raised(p), raised(q), at(q, y)], sill)
    }
  }

  // The west return faces the lower cut. Its two high windows are
  // separate openings; no extrapolation of the front rhythm to the rear.
  const left = rowFrame(m, g, a, grade)
  const fromFront = (d) => left.length * (1 - d / F[1])
  const lightsWest = [2.37, 5.61].map((d) =>
    opening(fromFront(d), 7.12, 7.99, 0.38, 0.4, 0.18, 'upper'),
  )
  const returnOutline = [
    [0, -0.6],
    [left.length, -0.6],
    [left.length, eave],
    [fromFront(ridge), hi],
    [fromFront(7.5), hi],
    [fromFront(7.5), mid],
    [fromFront(D[1]), mid],
    [fromFront(D[1]), low],
    [0, low],
  ]
  wall(left, returnOutline, lightsWest, 0.81)
  joints(left, returnOutline, lightsWest, 0xa55b44, 3.52)
  for (const { x } of lightsWest) left.box(x - 0.5, 7.01, -0.01, x + 0.5, 7.12, 0.093, sill)
  const { box } = left
  box(fromFront(7.5), hi - 0.09, -0.03, fromFront(ridge), hi + 0.04, 0.04, iron)
  box(fromFront(ridge + 0.2), hi, -0.21, fromFront(ridge), hi + 0.18, 0.025, brick)
  box(fromFront(ridge + 0.23), hi + 0.18, -0.23, fromFront(ridge - 0.02), hi + 0.23, 0.042, sill)
  box(fromFront(D[1]), mid - 0.42, -0.02, left.length, mid - 0.34, 0.052, 0x7e4737)
  box(fromFront(D[1]), 0, -0.01, left.length, 1.77, 0.024, 0x933f35)
}
