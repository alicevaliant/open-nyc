import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 75½ Bedford. Looking into the lot: +x toward No. 77, +z out to the gate.
const brick = 0xaa5943,
  coping = 0x885044,
  charcoal = 0x242329,
  iron = 0x37363a,
  steel = 0x484548,
  brass = 0xc6a675

const entry = [0.12, 0.15, 1.09, 2.43]
const lights = [
  [1.33, 0.815, 2.69, 2.43],
  [0.52, 3.39, 2.64, 4.8],
  [0.48, 5.98, 2.59, 7.47],
]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Mortar and clipped stretchers. The taper and rake belong to the roof,
// not to this wall; keep the bond continuous through changes of pier width.
function bond(f, l, y, r, h) {
  panel(f, l, y, r, h, 0, 0xbd927a)
  const tints = [0xb36a50, brick, 0xaf624e, 0x975547, 0xa75d49, 0xbb7154, 0xa35c4d]
  for (let j = Math.floor(y / 0.074); j * 0.074 < h; j++) {
    const a = Math.max(y, j * 0.074), b = Math.min(h, j * 0.074 + 0.064)
    if (b - a < 0.008) continue
    for (let i = 0; i < 16; i++) {
      const x = i * 0.211 - (j % 2) * 0.1055
      const left = Math.max(l, x), right = Math.min(r, x + 0.2)
      if (right - left < 0.01) continue
      const tint = tints[(i * 13 + j * 3 + ((i * j * 7) % 11)) % tints.length]
      panel(f, left, a, right, b, 0.007, tint)
    }
  }
}

function elevation(f, eave) {
  const holes = [entry, ...lights]
  const cuts = [...new Set(holes.flatMap(([, y, , h]) => [y, h]))].sort((a, b) => a - b)
  let bottom = 0
  panel(f, 0, -0.6, f.length, 0, 0, coping)
  for (const top of [...cuts, eave]) {
    let start = 0
    for (const [l, y, r, h] of holes) {
      if (y >= top || h <= bottom) continue
      bond(f, start, bottom, l, top)
      start = r
    }
    bond(f, start, bottom, f.length, top)
    bottom = top
  }
}

function shell(f, { ring, fit: { deck, crown } }) {
  const { face, length: w } = f
  const [a, b] = ring, unit = TILE / 4096
  const u = ((b[0] - a[0]) * unit) / w, v = ((b[1] - a[1]) * unit) / w
  const height = (d) => deck.intercept + deck.slope * d
  const roof = ring.map(([i, j]) => {
    const x = (i - a[0]) * unit, z = (j - a[1]) * unit
    const d = x * v - z * u
    return [x * u + z * v, height(d), -d]
  })
  const foot = ([x, , z]) => [x, -0.6, z]
  for (let i = 1; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    face([foot(p), foot(q), q, p], brick, 0, 0.79)
  }
  face(roof, 0x857976, 5)
  // A low raised rectangle in the middle of the scan, not another floor.
  const [l, r, near, far] = deck.patch
  const rim = [[l, near], [r, near], [r, far], [l, far]].map(([x, d]) => [x, height(d), -d])
  const up = ([x, y, z]) => [x, y + deck.rise, z]
  for (let i = 0; i < 4; i++) {
    const p = rim[i], q = rim[(i + 1) % 4]
    face([p, q, up(q), up(p)], 0x615652)
  }
  face(rim.map(up), 0x999898, 5)

  elevation(f, deck.intercept)
  // Seven flat treads. On the back of the 20 cm parapet follow both
  // nonparallel party lines, closing just the exposed riser of each step.
  const xs = [0, 0.44, 0.84, 1.25, 1.77, 2.21, 2.62, w]
  const back = (x, y) => {
    const [end, , z] = x === 0 ? roof[3] : roof[2]
    const inset = x === 0 || x === w ? ((end - x) * 0.2) / -z : 0
    return [x + inset, y, -0.2]
  }
  let previous = deck.intercept
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], right = xs[i + 1]
    const h = right ? crown.peak - Math.abs(i - 3) * crown.step : deck.intercept
    const low = Math.min(previous, h), high = Math.max(previous, h)
    const base = low === deck.intercept ? height(0.2) : low
    face([[x, low, 0], [x, high, 0], back(x, high), back(x, base)], brick, 0, 0.76)
    if (!right) break
    bond(f, x, deck.intercept, right, h - 0.054)
    panel(f, x, h - 0.054, right, h, 0, coping)
    face([[x, h, 0], [right, h, 0], back(right, h), back(x, h)], 0x9c7563)
    face([back(x, height(0.2)), back(right, height(0.2)), back(right, h), back(x, h)], brick, 0, 0.8)
    previous = h
  }
}

// The step, rowlock sills and lintels already close the horizontal cuts.
// Continue the soffit only where the deep recess runs past its lintel.
function reveal({ face }, [l, y, r, h], z, lintel) {
  for (const x of [l, r]) {
    face([[x, y, z], [x, h, z], [x, h, 0.008], [x, y, 0.008]], brick, 0, x === l ? 0.58 : 0.66)
  }
  face([[l, h, z], [r, h, z], [r, h, lintel], [l, h, lintel]], brick, 0, 0.43)
}

// Ground opening: four narrow lights. Above, four double-width leaves,
// each with its own fine centre muntin inside the heavier steel framing.
function casements(f, opening, floor) {
  const { box } = f
  const [l, y, r, h] = opening, z = -0.165
  const rows = floor ? 4 : 6
  const pitch = (r - l - 0.08) / 4, dy = (h - y - 0.096) / rows
  const tone = floor === 2
    ? [0x97b2bb, 0xc0c1b7, 0xb9bcb2, 0xbac4c1]
    : [0xb3aba0, 0xc1bcaa, 0xbeb6a8, 0xb0ae9f]
  reveal(f, opening, z, floor ? -0.15 : -0.13)
  for (const x of [l, r - 0.044]) box(x, y, z, x + 0.044, h, -0.065, charcoal)
  for (const b of [y, h - 0.049]) box(l, b, z, r, b + 0.049, -0.074, iron)
  for (let i = 0; i < 4; i++) {
    const left = l + 0.04 + i * pitch, right = left + pitch
    if (i) {
      const width = i === 2 ? 0.032 : 0.022
      box(left - width, y + 0.04, z, left + width, h - 0.04, -0.068, iron)
    }
    const centre = (left + right) / 2
    if (floor) box(centre - 0.01, y + 0.045, z, centre + 0.01, h - 0.045, -0.125, steel)
    const top = floor ? h - 0.043 : h - 0.048 - dy
    panel(f, left, y + 0.043, right, top, z, tone[i], floor === 1 ? 9.25 : 9.375)
    if (!floor) panel(f, left, top, right, h - 0.043, z, 0x535963, 9.375)
  }
  for (let j = 1; j < rows; j++) {
    const b = y + 0.048 + j * dy
    box(l + 0.04, b - 0.011, z - 0.003, r - 0.04, b + 0.011, -0.117, iron)
  }
  if (floor) box(l - 0.012, h, -0.15, r + 0.012, h + 0.037, 0.018, charcoal)
  box(l - 0.035, y - 0.081, -0.151, r + 0.035, y, 0.069, 0x925339)
  const n = floor ? 21 : 14
  for (let i = 1; i < n; i++) {
    const x = l - 0.035 + ((r - l + 0.07) * i) / n
    panel(f, x, y - 0.08, x + 0.009, y, 0.074, 0xbc8966)
  }
}

// Closed circular boss, with a turned edge. Used for the two locks and
// the small red plaque. The photograph doesn't resolve its inscription.
function boss({ face }, x, y, radius, back, z, color, edge) {
  const point = (a, r, depth) => [x + Math.cos(a) * r, y + Math.sin(a) * r, depth]
  const n = radius > 0.1 ? 24 : 10
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n
    const p = point(a, radius, z), q = point(b, radius, z)
    const l = point(a, radius * 0.87, z + 0.004), r = point(b, radius * 0.87, z + 0.004)
    face([p, q, point(b, radius, back), point(a, radius, back)], edge, 0, 0.8)
    face([p, q, r, l], edge)
    face([l, r, [x, y, z + 0.004]], color)
  }
}

function doorway(f) {
  const { face, box } = f
  const [l, y, r, h] = entry
  // The one long stone bears over the door and ground-floor window alike.
  box(0.02, h, -0.13, f.length - 0.035, 2.75, 0.076, 0x957160)
  boss(f, 0.56, 3.02, 0.156, 0, 0.039, 0xad4244, 0x682e29)
  for (const [b, half] of [[3.072, 0.055], [3.03, 0.088], [3.005, 0.078], [2.98, 0.061]]) {
    panel(f, 0.56 - half, b, 0.56 + half, b + 0.008, 0.05, 0xc77369)
  }
  reveal(f, entry, -0.49, -0.13)
  box(0.095, 0, -0.493, 1.116, y, 0.31, 0x736963)
  box(l, y, -0.49, r, y + 0.025, -0.355, brass)
  panel(f, l, y, r, 2.13, -0.49, 0x222129)
  panel(f, l, 2.13, r, h, -0.49, 0x704c38)
  for (const x of [l, r - 0.081]) box(x, y, -0.497, x + 0.081, 2.13, -0.393, iron)
  box(l, 2.11, -0.495, r, 2.173, -0.381, charcoal)
  for (const x of [0.28, 0.66]) {
    for (const [b, top] of [[0.34, 0.91], [0.976, 1.108], [1.184, 2.015]]) {
      const rect = (a, z) => [
        [x + a, b + a, z], [x + 0.27 - a, b + a, z],
        [x + 0.27 - a, top - a, z], [x + a, top - a, z],
      ]
      const outer = rect(0, -0.49), rim = rect(0.013, -0.469), inner = rect(0.029, -0.485)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([outer[i], outer[j], rim[j], rim[i]], iron)
        face([rim[i], rim[j], inner[j], inner[i]], steel, 0, [1.2, 0.72, 0.47, 0.81][i])
      }
      face(inner, 0x191921)
    }
  }
  box(0.565, 1.91, -0.495, 0.645, 1.99, -0.46, brass)
  panel(f, 0.583, 1.928, 0.627, 1.972, -0.454, 0x937963)
  box(1.112, 0.265, 0, 1.258, 0.405, 0.025, iron)
  panel(f, 1.127, 0.28, 1.243, 0.39, 0.031, 0xb1ada1)
  box(0.479, 0.241, -0.495, 0.73, 0.309, -0.452, brass)
  panel(f, 0.497, 0.269, 0.712, 0.287, -0.445, iron)
  boss(f, 0.256, 1.016, 0.038, -0.493, -0.385, 0xd3b997, brass)
  boss(f, 0.256, 1.137, 0.025, -0.493, -0.47, brass, steel)

  // A small four-sided lantern suspended inside the reveal.
  box(0.592, 2.377, -0.253, 0.618, h, -0.227, charcoal)
  box(0.495, 2.35, -0.347, 0.715, 2.388, -0.133, iron)
  box(0.54, 2.199, -0.304, 0.67, 2.223, -0.176, iron)
  const pane = (width, b) => [
    [0.605 - width, b, -0.24 + width], [0.605 + width, b, -0.24 + width],
    [0.605 + width, b, -0.24 - width], [0.605 - width, b, -0.24 - width],
  ]
  const top = pane(0.09, 2.351), bottom = pane(0.06, 2.22)
  const inset = (p, q) => p.map((v, k) => v + 0.064 * (q[k] - v))
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const a = bottom[i], b = bottom[j], c = top[j], d = top[i]
    face([a, inset(a, b), inset(d, c), d], charcoal)
    face([b, inset(b, a), inset(c, d), c], charcoal)
    face([inset(a, b), inset(b, a), inset(c, d), inset(d, c)], 0xffcc78, 9)
  }
}

function downpipe({ box, face }) {
  // Tapered hopper and the foot kicking back over the brick plinth.
  const section = (y, w, z) => [[2.85 - w, y, 0], [2.85 + w, y, 0], [2.85 + w, y, z], [2.85 - w, y, z]]
  let last = section(0.215, 0.049, 0.216)
  face(last, charcoal)
  for (const next of [section(0.35, 0.049, 0.108), section(7.79, 0.049, 0.108), section(8, 0.14, 0.219)]) {
    for (let i = 1; i <= 3; i++) {
      const j = (i + 1) % 4
      face([last[i], last[j], next[j], next[i]], iron, 0, i === 2 ? 1 : 0.73)
    }
    last = next
  }
  box(2.695, 7.979, 0, 3.005, 8.022, 0.231, charcoal)
  for (const y of [0.36, 2.78, 5.32, 7.74]) box(2.782, y, 0, 2.918, y + 0.044, 0.129, charcoal)
}

// A gate before the step, then a longer fixed panel. One circle between
// each pair of uprights, with actual daylight through the centre.
function court({ box, face }) {
  const z = 0.83
  box(1.15, -0.03, 0.017, 2.991, 0.075, 0.87, 0x695957)
  for (const x of [0.056, 1.17, 2.964]) {
    box(x - 0.026, 0, z - 0.026, x + 0.026, 1.72, z + 0.026, charcoal)
    for (const h of [0.111, 1.635]) box(x - 0.039, h, z - 0.039, x + 0.039, h + 0.049, z + 0.039, steel)
    if (x === 1.17) continue
    for (const h of [0.138, 1.489]) box(x - 0.017, h, 0, x + 0.017, h + 0.028, z, charcoal)
    for (let j = 1; j <= 5; j++) {
      const d = 0.137 * j
      box(x - 0.011, 0.08, d - 0.011, x + 0.011, 1.614, d + 0.011, iron)
    }
  }
  for (const [l, r, n] of [[0.072, 1.138, 7], [1.192, 2.95, 11]]) {
    const pitch = (r - l) / n
    for (const h of [0.115, 1.327, 1.487]) box(l, h, z - 0.017, r, h + 0.027, z + 0.017, charcoal)
    for (let i = 0; i < n; i++) {
      const x = l + i * pitch
      if (i) box(x - 0.011, 0.119, z - 0.011, x + 0.011, 1.673, z + 0.011, iron)
      const point = (j, radius) => {
        const a = (Math.PI * j) / 6
        return [x + pitch / 2 + radius * Math.sin(a), 1.42 + radius * Math.cos(a), z]
      }
      for (let j = 0; j < 12; j++) {
        face([point(j, 0.071), point(j + 1, 0.071), point(j + 1, 0.058), point(j, 0.058)], charcoal)
      }
    }
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  lights.forEach((opening, i) => casements(f, opening, i))
  doorway(f)
  downpipe(f)
  court(f)
}
