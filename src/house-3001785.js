import earcut from 'earcut'
import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'

// 151 Willow. Local y=0 at the door, +z down the drive. The garage and
// entrance have segmental heads; only the four upper lights are semicircles.
const brick = 0xba6057, joint = 0xcf796c, black = 0x232128, edge = 0x45424a, brass = 0xc59c63
const centers = [1.07, 3.13, 5.2, 7.23]
function bay(x, y, spring, r, rise, z, teeth) {
  const radius = (r * r + rise * rise) / (2 * rise)
  const half = Math.asin(Math.min(1, r / radius))
  const arc = (i, extra = 0) => {
    const a = (i / teeth - 1) * half
    return [x + (radius + extra) * Math.sin(a), spring + rise - radius + (radius + extra) * Math.cos(a)]
  }
  const rim = Array.from({ length: 2 * teeth + 1 }, (_, i) => arc(i))
  return { x, y, spring, r, z, arc, rim, hole: [[x - r, y], ...rim, [x + r, y]] }
}
const bays = [
  bay(0.88, 1.1, 2.99, 0.47, 0.07, -0.21, 9),
  bay(4.06, 0.012, 2.72, 1.38, 0.32, -0.24, 23),
  bay(7.45, 0.045, 2.98, 0.46, 0.08, -0.32, 9),
  ...centers.map((x) => bay(x, 4.04, 5.47, 0.47, 0.47, -0.16, 16)),
]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function front(f, height) {
  const outline = [[0, -0.88], [f.length, -0.88], [f.length, height], [0, height]]
  const points = [...outline]
  const holes = bays.map(({ hole }) => points.push(...hole) - hole.length)
  const ids = earcut(points.flat(), holes)
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map((k) => [...points[k], 0]), brick)
  }
  // Clip bed joints to the same arches; suggest the stagger of the bond
  // with occasional vertical joints and slightly darker stretchers.
  for (let i = 1; i < 84; i++) {
    const y = i * 0.078, cuts = [0, f.length]
    for (const { hole } of bays) {
      let [a, b] = hole.at(-1)
      for (const [x, h] of hole) {
        if ((h > y) !== (b > y)) cuts.push(a + (x - a) * (y - b) / (h - b))
        a = x
        b = h
      }
    }
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      panel(f, l, y - 0.004, r, y + 0.004, 0.007, joint)
      for (let x = (i * 0.33) % 1.54; x < r - 0.035; x += 1.54) {
        if (x < l + 0.04) continue
        panel(f, x, y - 0.074, x + 0.009, y - 0.004, 0.007, joint)
        if (x + 0.22 < r && (i + j) % 3 === 1)
          panel(f, x + 0.009, y - 0.074, x + 0.22, y - 0.004, 0.007, 0xb55a50)
      }
    }
  }
}

function reveal(f, { x, y, spring, r, z, rim, arc, hole }) {
  const at = (p, d) => [...p, d]
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i], b = hole[(i + 1) % hole.length]
    const sill = i === hole.length - 1
    f.face([at(a, 0), at(a, z), at(b, z), at(b, 0)], sill ? 0x99867a : brick, 0, sill ? 1 : 0.58)
  }
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i]
    const pane = y > 1 ? 0x9cb2c0 : 0x504f55
    f.face([[x, spring, z], at(a, z), at(b, z)], pane, 9.375)
    f.face([at(a, z + 0.04), at(b, z + 0.04), at(arc(i, -0.061), z + 0.04), at(arc(i - 1, -0.061), z + 0.04)], black)
    // A continuous raised arch with alternating projecting and recessed
    // bricks on the intrados. Return the teeth to the face of the wall.
    const inner = i % 2 ? 0.075 : 0.162
    const p = arc(i - 1, inner), q = arc(i, inner), s = arc(i, 0.238), t = arc(i - 1, 0.238)
    const strip = (l, r, light) => f.face([at(l, 0), at(r, 0), at(r, 0.063), at(l, 0.063)], brick, 0, light)
    f.face([p, q, s, t].map((v) => at(v, 0.063)), i % 2 ? 0xc36559 : 0xbe5d52)
    strip(p, q, 0.53)
    strip(s, t, 1.08)
    strip(p, i === 1 ? t : arc(i - 1, i % 2 ? 0.162 : 0.075), 0.72)
    if (i === rim.length - 1) strip(q, s, 0.72)
  }
  for (const a of [x - r, x + r - 0.06]) f.box(a, y, z - 0.06, a + 0.06, spring, z + 0.04, black)
}

function sash(f, { x, y, spring, r, z }) {
  const { box, face } = f
  const l = x - r, right = x + r
  for (const [low, high, depth] of [[y, 4.96, z - 0.055], [4.96, spring, z]]) {
    panel(f, l, low, right, high, depth, x < 4 ? 0x8599a7 : 0x99b4c3, 9.375)
    box(x - 0.012, low, depth, x + 0.012, high === spring ? 5.89 : high, depth + 0.024, black)
  }
  for (const [h, w, d] of [[4.53, 0.012, -0.192], [4.96, 0.031, -0.105], [5.39, 0.012, -0.133]])
    box(l + 0.05, h - w, -0.22, right - 0.05, h + w, d, black)
  box(l, y - 0.07, -0.23, right, y + 0.008, 0.074, edge)
  // Boxes project beyond the masonry. Two tapered iron knees under each.
  box(x - 0.53, 3.84, 0.035, x + 0.53, 4.1, 0.335, black)
  box(x - 0.545, 4.06, 0.02, x + 0.545, 4.11, 0.353, 0x343336)
  for (const a of [x - 0.33, x + 0.33]) {
    box(a - 0.022, 3.43, 0, a + 0.022, 3.89, 0.05, black)
    for (const u of [a - 0.018, a + 0.018])
      face([[u, 3.48, 0.03], [u, 3.84, 0.29], [u, 3.84, 0.21], [u, 3.61, 0.03]], black)
  }
  for (let i = 0; i < 12; i++) {
    const a = x - 0.46 + i * 0.08
    face([[a - 0.071, 4.1, 0.24], [a + 0.06, 4.1, 0.22], [a + 0.05 * Math.cos(i), 4.19 + 0.043 * Math.sin(5 * i + x), 0.165]], i % 2 ? 0x566b32 : 0x7c7f43)
  }
}

// Chamfer around a sunken field; the center panel and the bevel meet
// edge to edge. Also used at the four large coffers of the cornice.
function field(f, l, y, r, h, z, bevel, tint) {
  const ring = (a, d) => [[l + a, y + a, d], [r - a, y + a, d], [r - a, h - a, d], [l + a, h - a, d]]
  const outer = ring(0, z), inner = ring(bevel, z - 0.022)
  const back = ring(0, z - 0.09)
  f.face(inner, tint)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([outer[i], outer[j], back[j], back[i]], black)
    f.face([outer[i], outer[j], inner[j], inner[i]], edge, 0, [1.32, 0.83, 0.5, 0.68][i])
  }
}

function ground(f) {
  const { box, face } = f
  const [window, drive, entry] = bays
  function fanlight({ x, spring, r, z }, rail) {
    panel(f, x - r, rail, x + r, spring, z, 0x56545c, 9.375)
    box(x - r, rail - 0.045, z - 0.02, x + r, rail + 0.025, z + 0.07, edge)
  }
  fanlight(drive, 2.41)
  box(3.98, 2.43, -0.25, 4.14, 3.03, -0.19, black)
  panel(f, 2.68, 0.012, 5.44, 2.41, -0.24, black)
  for (let i = 0; i < 6; i++) {
    const l = 2.81 + 0.41 * i + (i >= 3 ? 0.08 : 0)
    for (let j = 0; j < 4; j++) {
      const y = 0.14 + j * 0.56
      field(f, l, y, l + 0.375, y + 0.48, -0.197, 0.018, 0x33323a)
    }
  }
  box(4.03, 0.95, -0.25, 4.09, 1.11, -0.17, edge)
  box(4, 1, -0.175, 4.12, 1.035, -0.12, black)

  fanlight(entry, 2.23)
  box(6.95, 2.16, -0.29, 7.95, 2.21, 0.074, black)
  panel(f, 6.99, 0.045, 7.91, 2.23, -0.32, black)
  for (const l of [7.14, 7.53]) {
    field(f, l, 0.25, l + 0.23, 0.72, -0.272, 0.03, 0x27252a)
    field(f, l, 0.93, l + 0.23, 2.035, -0.272, 0.028, 0x38373e)
    panel(f, l + 0.03, 0.96, l + 0.2, 2, -0.287, 0x555967, 9.375)
  }
  lettering(f, '151', 7.45, 1.81, -0.26, 0.13, 0.078, brass, 0.96, 0)
  box(7.376, 1.795, -0.33, 7.524, 1.899, -0.269, black)
  box(7.34, 0.805, -0.32, 7.56, 0.865, -0.23, edge)
  for (const [a, h] of [[7.45, 1.67], [7.81, 1.29], [7.81, 1]]) {
    box(a - 0.034, h - 0.08, -0.32, a + 0.034, h + 0.06, -0.25, 0x906e4a)
    box(a - 0.024, h - 0.035, -0.255, a + 0.024, h + 0.013, -0.21, brass)
  }

  fanlight(window, 1.12)
  box(0.85, 1.1, -0.22, 0.91, 3.01, -0.13, black)
  for (let i = 0; i < 5; i++) box(0.45, 1.33 + 0.387 * i, -0.22, 1.31, 1.36 + 0.387 * i, -0.12, black)
  for (const h of [1.15, 2.96]) box(0.45, h, -0.16, 1.31, h + 0.03, -0.065, black)
  for (let i = 0; i < 9; i++) {
    const point = (j, a) => [0.51 + 0.092 * i + a + 0.014 * Math.sin(j * 1.57), 1.16 + j * 0.091, -0.078]
    for (let j = 0; j < 20; j++) face([point(j, 0), point(j, 0.014), point(j + 1, 0.014), point(j + 1, 0)], edge)
  }
}

function hardware({ face, box }) {
  for (const x of [...centers, 4.15]) {
    const pt = (i) => {
      const r = i % 2 ? 0.052 : 0.139, a = Math.PI * i / 5
      return [x + r * Math.sin(a), 3.55 + r * Math.cos(a), 0.009]
    }
    for (let i = 0; i < 10; i++) face([pt(i), pt(i + 1), [x, 3.55, 0.086]], i % 2 ? black : edge)
  }
  for (const x of [2.1, 5.95]) {
    box(x - 0.021, 2, 0, x + 0.021, 2.39, 0.184, black)
    const pt = (j, r, h) => [x + r * Math.cos(j * Math.PI / 3), h, 0.18 + r * Math.sin(j * Math.PI / 3)]
    for (let j = 0; j < 6; j++) {
      const a = pt(j, 0.135, 2.31), b = pt(j + 1, 0.135, 2.31)
      face([pt(j, 0.047, 2.14), pt(j + 1, 0.047, 2.14), b, a], 0xd9c1a1, 9, 0.83)
      face([a, b, pt(j + 1, 0.032, 2.46), pt(j, 0.032, 2.46)], edge, 0, 0.68 + j * 0.086)
      face([a, pt(j, 0.047, 2.14), pt(j + 0.15, 0.047, 2.14), pt(j + 0.08, 0.135, 2.31)], black)
    }
    box(x - 0.034, 2.44, 0.145, x + 0.034, 2.53, 0.215, black)
  }
}

function cornice(f) {
  const { box, length: w } = f
  box(0.12, 6.46, -0.01, w - 0.12, 7.24, 0.153, black)
  for (const [h, t, z, color] of [[6.44, 0.043, 0.22, edge], [6.49, 0.033, 0.184, 0x39363d],
    [6.9, 0.044, 0.195, edge], [7.17, 0.084, 0.39, 0x17161b], [7.25, 0.135, 0.46, edge],
    [7.375, 0.053, 0.497, black], [7.423, 0.047, 0.52, edge]])
    box(0.025, h, -0.045, w - 0.025, h + t, z, color)
  const pairs = [0.35, 2.07, 4.13, 6.22, 7.93]
  for (const [i, mid] of pairs.entries()) {
    for (const x of [mid - 0.145, mid + 0.145]) {
      box(x - 0.065, 6.5, 0.135, x + 0.065, 7.18, 0.243, 0x36343d)
      box(x - 0.071, 6.59, 0.15, x + 0.071, 6.69, 0.28, edge)
      box(x - 0.078, 6.93, 0.21, x + 0.078, 7.15, 0.37, 0x39373e)
      box(x - 0.092, 7.1, 0.17, x + 0.092, 7.16, 0.394, edge)
    }
    if (!i) continue
    const l = pairs[i - 1] + 0.305, r = mid - 0.305
    field(f, l, 6.575, r, 6.846, 0.232, 0.046, 0x34323b)
    for (let j = 0; j < 7; j++) {
      const x = l + (r - l) * (j + 0.5) / 7
      box(x - 0.04, 7.014, 0.14, x + 0.04, 7.17, 0.29, edge)
    }
  }
}

function court({ face }, lift) {
  // A 10.4 m run stops short of the neighboring wall's outer end. The
  // fence is open between the bars, and all of its faces are vertical.
  const run = 10.4
  const p = (x, h, z) => [x, h - (lift * z) / run, z]
  function strip(l, r, a, b, h, color) {
    face([p(l, h, a), p(r, h, a), p(r, h, b), p(l, h, b)], color)
  }
  function side(x, a, b, y, h, color) {
    face([p(x, y, a), p(x, y, b), p(x, h, b), p(x, h, a)], color)
  }
  for (const [l, r, h, tint] of [[0.76, 1.65, 0.09, 0x514235], [1.65, 6.19, 0, 0xab6654], [6.19, 8.21, 0.038, 0xb47160]]) {
    strip(l, r, 0, run, h, tint)
    if (l !== 1.65) side(l, 0, run, -0.57, h, tint)
    face([p(l, h, run), p(r, h, run), p(r, -0.57, run), p(l, -0.57, run)], tint, 0, 0.76)
  }
  side(8.21, 0, run, -0.57, 0.038, 0xa55e50)
  side(1.65, 0, run, 0, 0.1, 0x735c4d)
  strip(1.55, 1.65, 0, run, 0.1, 0x846f5d)
  strip(6.19, 6.31, 0, run, 0.046, 0xca8570)
  for (const [l, r, h, count] of [[1.65, 6.19, 0.006, 20], [6.31, 8.21, 0.044, 9]]) {
    const w = (r - l) / count
    for (let i = 0; i < count; i++) {
      const x = l + w * i
      strip(x, x + 0.011, 0, run, h, 0x84564d)
      for (let j = i % 2; j < 48; j += 4) {
        const z = 0.106 + j * 0.213
        strip(x + 0.011, x + w, z, z + 0.012, h, 0x91584d)
      }
    }
  }
  for (const x of [0.815, 8.17]) {
    for (const h of [0.23, 1.86]) side(x, 0, run, h, h + 0.042, black)
    for (let j = 0; j < 80; j++) {
      const z = j * 0.13 + 0.016
      const post = j % 10 === 0 || j === 79
      side(x + 0.008, z, z + (post ? 0.065 : 0.024), post ? 0 : 0.25, post ? 2.05 : 1.97, black)
    }
  }
  // Low growth on the left and the one upright shrub between the doors.
  function bush(x, z, r, h, seed) {
    const ring = (j, low = false) => {
      const a = Math.PI * j / 4 + seed
      const spread = r * (0.89 + 0.1 * Math.cos(5 * a))
      const y = low ? 0.15 : 0.78 + 0.12 * Math.sin(3 * a + seed)
      return p(x + spread * Math.cos(a), h * y, z + spread * Math.sin(a))
    }
    for (let j = 0; j < 8; j++) {
      const a = ring(j), b = ring(j + 1)
      face([a, b, p(x, h, z)], j % 2 ? 0x5b693f : 0x435c38)
      face([a, b, ring(j + 1, true), ring(j, true)], j % 2 ? 0x394d37 : 0x34432c)
      if (h > 1) face([ring(j, true), ring(j + 1, true), p(x, 0, z)], 0x273426)
    }
  }
  for (let i = 0; i < 13; i++) bush(1.16, 0.52 + i * 0.77, 0.39, 0.67 + 0.21 * Math.cos(i * 5), i)
  bush(1.18, 1.26, 0.425, 1.63, 2)
  bush(6.31, 0.68, 0.58, 1.94, 3)
  bush(6.1, 0.61, 0.43, 2.1, 1)
  bush(6.6, 0.56, 0.35, 1.85, 4)
}

function shell(f, ring, { main, step, rear }) {
  const unit = TILE / 4096
  const [[i, j], [k, l]] = ring
  const u = (k - i) * unit / f.length, v = (l - j) * unit / f.length
  const [a, b, c, d] = ring.map(([x, z]) => [((x - i) * u + (z - j) * v) * unit, ((x - i) * v - (z - j) * u) * unit])
  const at = ([x, depth], h) => [x, h, -depth]
  const cut = ([x], [back, depth]) => [x + (back - x) * step / depth, step]
  const left = cut(a, d), right = cut(b, c)
  const hi = main.height, mid = hi + main.slope * step, lo = rear.height
  function wall(start, end, h, H, base = -0.88) {
    f.face([at(start, base), at(end, base), at(end, H), at(start, h)], brick, 0, 0.76)
  }
  wall(a, left, hi, mid)
  wall(b, right, hi, mid)
  wall(left, right, mid, mid, lo)
  wall(left, d, lo, lo)
  wall(right, c, lo, lo)
  wall(c, d, lo, lo)
  f.face([at(a, hi), at(b, hi), at(right, mid), at(left, mid)], 0x79777a, 5)
  f.face([left, right, c, d].map((q) => at(q, lo)), 0x8b8480, 5)
}

export function draw(m, { ring, fit }) {
  const lift = fit.entry - fit.ground
  const f = rowFrame(m, ring[0], ring[1], -0.68 + lift)
  shell(f, ring, fit)
  front(f, fit.main.height)
  for (const bay of bays) reveal(f, bay)
  for (const bay of bays.slice(3)) sash(f, bay)
  ground(f)
  hardware(f)
  cornice(f)
  court(f, lift)
}
