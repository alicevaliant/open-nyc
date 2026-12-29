import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 155 Willow, looking east. x follows the cornice, z comes out toward the street.
const brick = 0xa95146,
  trim = 0x30292a,
  shadow = 0x211e21,
  lead = 0x51474a,
  iron = 0x282427,
  stone = 0xa98371,
  edge = 0xc19c85,
  base = 0x815c51,
  slate = 0x57565c

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A shallow curved head for the attic lights only. y is the sill, h the spring.
function opening(l, y, r, h, rise = 0) {
  const arc = (t) => {
    const n = rise ? 10 : 1
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (i * Math.PI) / n
      return [(l + r) / 2 - ((r - l) / 2 - t) * Math.cos(a), h - t + rise * Math.sin(a)]
    })
  }
  const top = arc(0)
  return { l, y, r, h, top, inset: arc(0.055), hole: [[l, y], ...top, [r, y]] }
}

function wall({ face }, outline, bays, z, color) {
  const pts = outline.slice()
  const starts = bays.map(({ hole }) => {
    const offset = pts.length
    pts.push(...hole)
    return offset
  })
  const idx = earcut(pts.flat(), starts)
  for (let i = 0; i < idx.length; i += 3)
    face(idx.slice(i, i + 3).map((j) => [...pts[j], z]), color)
}

function reveal({ face }, { hole }, front, back, color) {
  let a = hole.at(-1)
  for (const b of hole) {
    face([[...a, front], [...b, front], [...b, back], [...a, back]], color, 0, a[1] < b[1] ? 0.76 : 0.57)
    a = b
  }
}

function sash(f, bay, front, lit, attic = false) {
  const { box, face } = f
  const { l, y, r, h, top, inset } = bay
  const z = front - (attic ? 0.112 : 0.193)
  reveal(f, bay, front, z, attic ? lead : brick)
  const glass = lit ? 0xc2ad8e : 0x87999e,
    kind = lit ? 9.25 : 9.375,
    mid = (h + y) / 2 + (attic ? 0.09 : 0)
  panel(f, l, y, r, h, z, glass, kind)
  for (let i = 1; i < top.length; i++) {
    const a = top[i - 1], b = top[i]
    if (attic) face([[(l + r) / 2, h, z], [...a, z], [...b, z]], glass, kind)
    face([a, b, inset[i], inset[i - 1]].map((p) => [...p, z + 0.045]), trim)
  }
  for (const x of [l, r - 0.054]) box(x, y, z - 0.01, x + 0.054, h, z + 0.043, trim)
  box(l, y, z, r, y + 0.063, z + 0.052, trim)
  box(l, mid - 0.032, z, r, mid + 0.032, z + 0.071, shadow)
  // Delicate glazing bars; the meeting rail stands proud of both sashes.
  for (const i of [1, 2]) {
    const a = l + (i * (r - l)) / 3
    panel(f, a - 0.011, y, a + 0.011, h + (attic ? 0.15 : 0), z + 0.021, trim)
  }
  for (const a of [(y + mid) / 2, (h + mid) / 2])
    panel(f, l, a - 0.011, r, a + 0.011, z + 0.023, trim)
}

function lintel(f, { l, h, r }, width) {
  const a = l - 0.114, b = r + 0.114
  f.box(a, h, -0.036, b, h + width, 0.064, stone)
  for (const [p, q] of [[a, a + 0.21], [a + 0.21, b - 0.21], [b - 0.21, b]]) {
    panel(f, p + 0.012, h + 0.024, q - 0.012, h + width - 0.024, 0.074, base)
    f.box(p + 0.032, h + 0.043, 0.063, q - 0.032, h + width - 0.043, 0.088, edge)
  }
}

function entry(f, bay) {
  const { box, face } = f
  const { l, y, r } = bay
  const x = (l + r) / 2
  reveal(f, bay, 0, -0.48, trim)
  lintel(f, bay, 0.246)
  box(l, 1.4, -0.49, r, y + 0.024, 0.17, edge)
  // Recessed six-panel leaf and narrow panels in the jambs, below the transom.
  panel(f, l, y, r, 3.8, -0.48, shadow)
  for (const a of [x - 0.491, x + 0.04]) {
    for (const [b, t] of [[1.57, 2.17], [2.28, 3.19], [3.29, 3.66]]) {
      box(a, b, -0.49, a + 0.451, t, -0.451, lead)
      box(a + 0.03, b + 0.033, -0.454, a + 0.421, t - 0.033, -0.426, trim)
    }
  }
  for (const a of [l + 0.07, r - 0.25]) {
    box(a, y, -0.47, a + 0.18, 3.77, -0.068, trim)
    for (let i = 0; i < 4; i++) {
      const p = a + 0.021 + 0.04 * i
      panel(f, p, 1.71, p + 0.017, 3.57, -0.059, lead)
    }
    for (const [b, t, over] of [[y, 1.67, 0.04], [1.67, 1.72, 0.07], [3.57, 3.63, 0.04], [3.63, 3.72, 0.09]])
      box(a - over, b, -0.22, a + 0.18 + over, t, over, trim)
  }
  box(x + 0.493, 2.43, -0.49, x + 0.553, 2.61, -0.393, 0xb39251)
  box(x - 0.14, 2.16, -0.45, x + 0.14, 2.211, -0.38, 0xa38758)
  box(l - 0.06, 3.72, -0.49, r + 0.06, 3.82, 0.11, trim)
  for (const a of [l - 0.122, r - 0.12]) box(a, 3.68, -0.12, a + 0.242, 3.88, 0.14, stone)
  panel(f, l, 3.82, r, 4.37, -0.34, 0x9e8b74, 9.25)
  for (const a of [l, r - 0.116]) box(a, 3.81, -0.35, a + 0.116, 4.37, -0.245, trim)
  for (let i = 0; i < 4; i++) {
    const a = l + 0.105 + 0.398 * i
    const rim = [[a, 4.09], [a + 0.199, 4.355], [a + 0.398, 4.09], [a + 0.199, 3.82]]
    const inner = rim.map(([u, v]) => [u * 0.86 + (a + 0.199) * 0.14, v * 0.86 + 4.09 * 0.14])
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([rim[j], rim[k], inner[k], inner[j]].map((p) => [...p, -0.31]), trim)
    }
  }
}

function windowBox({ box, face }, { l, r, y }) {
  const x = (l + r) / 2
  for (const a of [l + 0.09, r - 0.12]) {
    box(a, y - 0.37, 0, a + 0.03, y, 0.056, iron)
    for (const b of [a, a + 0.03]) {
      face([[b, y - 0.35, 0.04], [b, y - 0.16, 0.38], [b, y - 0.12, 0.38], [b, y - 0.31, 0.04]], iron)
    }
  }
  box(l - 0.09, y - 0.14, 0.13, r + 0.09, y + 0.033, 0.391, trim)
  box(l - 0.12, y + 0.033, 0.094, r + 0.12, y + 0.087, 0.413, lead)
  for (let i = 0; i < 9; i++) {
    const a = x + 0.155 * (i - 4), z = 0.28 + 0.055 * Math.sin(i * 4),
      h = y + 0.23 + 0.069 * Math.sin(i * 3.84)
    const rim = (j) => [a + 0.149 * Math.sin(j * Math.PI / 3), h - 0.027 + 0.04 * Math.cos(7 * i + 4 * j), z + 0.172 * Math.cos(j * Math.PI / 3)]
    for (let j = 0; j < 6; j++) {
      face([rim(j), rim(j + 1), [a, h + 0.092, z]], [0x54653a, 0x465732, 0x626d44][(i + j) % 3])
      face([rim(j), rim(j + 1), [a, y - 0.015, z + 0.126]], 0x37452b)
      if (j === 0 || j === 5) {
        const drop = y - 0.06 + 0.103 * Math.sin(i * 3.85 + j)
        face([rim(j), rim(j + 1), [a + (j ? -0.073 : 0.064), drop, 0.48]], j ? 0x48552c : 0x405032)
      }
    }
  }
}

function frontage(f) {
  const { box, length: w } = f
  const door = opening(0.46, 1.47, 2.26, 4.37)
  const bays = [door, opening(3.2, 2.1, 4.4, 4.2), opening(5.42, 2.1, 6.62, 4.2),
    ...[1.53, 3.85, 6.13].map((x) => opening(x - 0.6, 5.65, x + 0.6, 7.85))]
  wall(f, [[0, -0.6], [w, -0.6], [w, 9.2], [0, 9.2]], bays, 0, brick)
  for (let j = 0; j < 98; j++) {
    const y = 1.51 + 0.075 * j
    let left = 0
    const course = (right) => {
      panel(f, left, y, right, y + 0.008, 0.008, 0xb25b4e)
      for (let x = 0.115 * ((j * 5) % 10); x < right - 0.02; x += 1.15)
        if (x > left + 0.02) panel(f, x, y - 0.067, x + 0.009, y, 0.008, 0xae574a)
    }
    for (const bay of bays) {
      if (y + 0.008 < bay.y || y - 0.067 > bay.h) continue
      course(bay.l)
      left = bay.r
    }
    course(w)
  }
  box(0, -0.56, -0.02, w, 1.32, 0.061, base)
  box(0, 1.32, -0.01, w, 1.41, 0.103, stone)
  for (let j = 0; j < 4; j++) {
    const y = 0.3 * j + 0.11
    panel(f, 0, y, w, y + 0.015, 0.073, 0x684840)
    for (let a = j % 2 ? 0.52 : 0.98; a < w; a += 1.02)
      panel(f, a, y, a + 0.012, y + 0.3, 0.073, 0x684840)
  }
  entry(f, door)
  for (const bay of bays.slice(1)) {
    const { l, r, y } = bay
    sash(f, bay, 0, l === 3.2 || l < 1)
    lintel(f, bay, 0.206)
    box(l - 0.092, y - 0.099, -0.104, r + 0.092, y + 0.011, 0.14, stone)
    if (y < 3) windowBox(f, bay)
  }
  // Exposed end of the hood, shadow line and thin roll at the gutter.
  let y = 8.56
  for (const [h, z, color] of [[8.62, 0.084, trim], [8.72, 0.066, lead], [8.78, 0.128, stone],
    [8.94, 0.178, trim], [9.01, 0.296, lead], [9.09, 0.376, trim], [9.14, 0.404, lead], [9.23, 0.413, trim]]) {
    box(0, y, -0.021, w - 0.03, h, z, color)
    y = h
  }
  box(w - 0.159, 0.04, 0.021, w - 0.053, 8.93, 0.154, trim)
  for (const y of [0.17, 1.63, 4.44, 6.53, 8.45]) box(w - 0.177, y, 0.005, w - 0.039, y + 0.054, 0.177, lead)
}

function stoop({ face, box, length: w }) {
  const landing = 0.88, rise = 1.47 / 8, run = 0.263, end = landing + run * 7
  // The last rise is into a deeper landing. A stone lip overhangs each tread.
  for (let i = 0; i < 8; i++) {
    const y = (8 - i) * rise, z = landing + i * run, back = i ? z - run : 0.04
    box(0.38, -0.03, back, 2.34, y - 0.06, z, base)
    box(0.341, y - 0.06, back, 2.379, y, z + 0.032, stone)
  }
  function post(x, z, y, h) {
    box(x - 0.034, y, z - 0.034, x + 0.034, h, z + 0.034, iron)
    for (const t of [h - 0.139, h - 0.045])
      box(x - 0.059, t, z - 0.059, x + 0.059, t + 0.04, z + 0.059, lead)
    const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + 0.043 * a, h, z + 0.043 * b])
    for (let i = 0; i < 4; i++) face([rim[i], rim[(i + 1) % 4], [x, h + 0.111, z]], iron)
  }
  for (const x of [0.416, 2.304]) {
    post(x, landing, 1.4, 2.49)
    post(x, end, 0.13, 1.19)
    for (const top of [2.255, 2.379]) {
      box(x - 0.023, top, 0, x + 0.023, top + 0.042, landing, iron)
      const profile = (i) => [[-0.025, 0], [0.025, 0], [0.025, 0.048], [-0.025, 0.048]]
        .map(([a, b]) => [x + a, top + b - i * rise, landing + i * run])
      const l = profile(0), r = profile(7)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([l[i], l[j], r[j], r[i]], iron)
      }
    }
    for (let i = -6; i < 14; i++) {
      const z = landing + (i + 0.5) * run / 2
      const y = 1.47 - rise * Math.max(0, (i + 0.5) / 2)
      box(x - 0.013, y - (i < 0 ? 0 : rise), z - 0.013, x + 0.013, y + 0.916, z + 0.013, iron)
    }
  }
  // Keep a clear opening in the low fence in front of the steps.
  const left = 2.57, right = w - 0.23, z = 2.57
  box(left, -0.025, z - 0.13, right, 0.098, z + 0.105, base)
  for (const x of [left, (left + right) / 2, right]) post(x, z, 0.08, 1.22)
  for (const y of [0.24, 0.94, 1.03]) box(left, y, z - 0.021, right, y + 0.033, z + 0.021, iron)
  for (let i = 1; i < 36; i++) {
    if (i === 18) continue
    const x = left + (right - left) * i / 36
    box(x - 0.013, 0.08, z - 0.013, x + 0.013, 1.108, z + 0.013, iron)
    face([[x - 0.032, 1.107, z], [x, 1.187, z], [x + 0.032, 1.107, z]], trim)
  }
}

// The two gable fronts are cut for round-headed sashes. Carry each rake back
// to the pitch; the outer eave meets it sooner than the little ridge does.
function dormer(f, x, pitch, lit) {
  const { face, box } = f
  const front = -0.32, toe = 9.2 - front * pitch, shoulder = 11.22, apex = 11.58
  const bay = opening(x - 0.479, 9.71, x + 0.479, 10.936, 0.207)
  const peak = [x, apex], left = x - 0.64, right = x + 0.64
  wall(f, [[left, toe], [right, toe], [right, shoulder], peak, [left, shoulder]], [bay], front, trim)
  sash(f, bay, front, lit, true)
  box(left - 0.03, 9.634, front - 0.044, right + 0.03, 9.71, front + 0.077, lead)
  for (const side of [-1, 1]) {
    const a = x + side * 0.64
    face([[a, toe, front], [a, shoulder, front], [a, shoulder, -(shoulder - 9.2) / pitch]], 0x908982)
    const l = side < 0 ? a : a - 0.106
    box(l, toe, front - 0.02, l + 0.106, shoulder, front + 0.032, lead)
    const cap = (offset) => {
      const foot = [x + side * 0.768, shoulder - 0.072 + offset], ridge = [x, apex + offset]
      const tail = ([u, v]) => [u, v, -(v - 9.2) / pitch]
      return [[...foot, -0.153], [...ridge, -0.153], tail(ridge), tail(foot)]
    }
    const high = cap(0.067), low = cap(-0.018)
    face(high, slate, 5, side > 0 ? 1.1 : 0.87)
    face(low, trim, 0, 0.6)
    face([high[0], high[1], low[1], low[0]], lead)
    face([high[0], high[3], low[3], low[0]], trim)
  }
}

function roof(f, ring, fit) {
  const { face, box, length: w } = f
  const [a, b] = ring
  const unit = TILE / 4096, u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const [, , corner, D, E, F, G, H, party] = [...ring, fit.partyEnd].map(([i, j]) => {
    const x = (i - a[0]) * unit, z = (j - a[1]) * unit
    return [x * u + z * v, x * v - z * u]
  })
  const north = H[0] / H[1], south = (party[0] - w) / party[1]
  // Extend the back edge to the exposed north wall; trim the 11 cm map
  // overlap on the other end to the party line of 157, in the same feature.
  const skew = (D[1] - corner[1]) / (D[0] - corner[0])
  const cross = (x, slope) => (D[1] + (x - D[0]) * skew) / (1 - slope * skew)
  const depth = cross(0, north), rear = cross(w, south)
  const C = [w + south * rear, rear]
  const J = [north * depth, depth]
  const at = ([x, d], h) => [x, h, -d]
  const side = (a, b, light) => {
    face([a, b, [b[0], -0.6, b[2]], [a[0], -0.6, a[2]]], brick, 0, light)
  }
  const sections = fit.profile.map(([d, y]) => [[north * d, y, -d], [w + south * d, y, -d]])
  sections.push([at(J, fit.rearEave), at(C, fit.rearEave)])
  for (let i = 1; i < sections.length; i++) {
    const [l, r] = sections[i - 1], [backL, backR] = sections[i]
    side(l, backL, 0.8)
    side(r, backR, 0.75)
    face([l, r, backR, backL], slate, 5, [0, 1.05, 1.09, 0.96, 0.86][i])
    // Slight raised seams turn with the roof. Keep them below the dormer sills.
    for (let j = 1; j < 15; j++) {
      const seam = (a, b, offset) => [a[0] + (b[0] - a[0]) * j / 15 + offset, a[1] + 0.012, a[2] + (b[2] - a[2]) * j / 15]
      face([seam(l, r, 0), seam(l, r, 0.022), seam(backL, backR, 0.022), seam(backL, backR, 0)], lead)
    }
  }
  // On the exposed end, bed joints stop at the rake. Neither photograph
  // gives enough of this return to place any openings on it.
  for (let j = 0; j < 179; j++) {
    const y = 0.085 + 0.075 * j
    let front = 0, back = depth
    for (let i = 1; i < sections.length; i++) {
      const [a] = sections[i - 1], [b] = sections[i]
      if ((y < a[1]) === (y < b[1])) continue
      const d = -a[2] - (b[2] - a[2]) * (y - a[1]) / (b[1] - a[1])
      if (a[1] < b[1]) front = d + 0.042
      else back = d - 0.042
    }
    const point = (d, h) => [north * d - 0.008, h, -d]
    face([point(front, y), point(back, y), point(back, y + 0.008), point(front, y + 0.008)], 0xb15b4e, 0, 0.78)
  }
  side(at(C, fit.rearEave), at(D, fit.rearEave), 0.88)
  const [h, sx, sd] = fit.wing
  const wing = [J, D, E, F, G, H].map(([x, d]) => at([x, d], h + sx * x + sd * d))
  face([at(J, fit.rearEave), at(D, fit.rearEave), wing[1], wing[0]], brick, 0, 0.88)
  for (let j = 1; j < wing.length; j++) side(wing[j], wing[(j + 1) % wing.length], 0.81)
  // Split the L at E; this leaves the mapped notch empty.
  face([wing[0], wing[1], wing[2], wing[5]], 0x756f6b, 5)
  face([wing[5], wing[2], wing[3], wing[4]], 0x756f6b, 5)

  const pitch = (fit.profile[1][1] - 9.2) / fit.profile[1][0]
  dormer(f, 2.43, pitch, false)
  dormer(f, 5.47, pitch, true)
  // The scan resolves a broad shed on the rear pitch, but not its lights.
  const shed = (x) => [[x, 11.39, -10.15], [x, 11.14, -12.78], [x, 9.28, -12.78]]
  const l = shed(3.93), r = shed(6.81)
  face(l, lead)
  face(r, lead)
  face([l[0], l[1], r[1], r[0]], 0x6c6769, 5)
  face([l[1], r[1], r[2], l[2]], lead)
  for (const [x, d, end, top] of [[7, 2.33, 3.86, 15.12], [7.39, 12.19, 12.86, 14.19]]) {
    box(x, 9.3, -end, x + 0.35, top - 0.17, -d, 0x984e40)
    box(x - 0.026, top - 0.17, -end - 0.026, x + 0.376, top - 0.08, -d + 0.026, brick)
    box(x - 0.046, top - 0.08, -end - 0.046, x + 0.396, top, -d + 0.046, stone)
    for (let z = d + 0.158; z < end - 0.105; z += 0.473)
      box(x + 0.065, top, -z - 0.111, x + 0.285, top + 0.053, -z + 0.111, shadow)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roof(f, ring, fit)
  frontage(f)
  stoop(f)
}

// Joinery shared with the matching pair of dormers and bays at 157.
export { panel, opening, wall, reveal, sash, lintel, entry, windowBox, stoop, dormer }
