import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'
import { roofCap } from '../../kit/roofs.js'
import { ironScroll } from '../../kit/scrolls.js'
import { dividedLight } from '../../kit/windows.js'

const brick = 0xac6846, shaded = 0x86543f, red = 0x965137
const terracotta = 0xb77150, pale = 0xbe987b, buff = 0xaa8663
const tread = 0xb49473, sash = 0x443831, iron = 0x332928, glass = 0x33424a
const slab = -0.52, landing = 2.35
const axes = [0.95, 2.26, 3.69]
const cellar = [2.51, 3.70].map(x => [x - 0.36, 0.39, x + 0.36, 1.84])
const parlor = [2.51, 3.70].map(x => [x - 0.36, 3.09, x + 0.36, 5.36])
const middle = axes.map(x => [x - 0.365, 6.68, x + 0.365, 8.50])
const upper = axes.map(x => [x - 0.36, 9.91, x + 0.36, 11.77])

const rect = ([l, y, r, h]) => [[l, y], [r, y], [r, h], [l, h]]
const at = ([x, y], z) => [x, y, z]

// Points run right to left from the spring line. The pointed head uses two
// equal circles with centers on opposite sides of the opening.
function curve(x, y, half, rise, pointed, count = 24) {
  if (!pointed) return Array.from({ length: count + 1 }, (_, i) => {
    const a = i * Math.PI / count
    return [x + half * Math.cos(a), y + rise * Math.sin(a)]
  })
  const c = (rise * rise - half * half) / (2 * half)
  const max = Math.atan2(rise, c)
  return Array.from({ length: count + 1 }, (_, i) => {
    const k = 2 * i / count, u = Math.min(k, 2 - k) * max
    const dx = (half + c) * Math.cos(u) - c
    return [x + Math.sign(1 - k) * dx, y + (half + c) * Math.sin(u)]
  })
}

function arched([l, y, r, h], rise, pointed = false) {
  return [[l, y], [r, y], ...curve((l + r) / 2, h, (r - l) / 2, rise, pointed)]
}

function wall(f, w, h, holes) {
  const points = rect([0, slab, w, h]), starts = []
  for (const hole of holes) {
    starts.push(points.length)
    points.push(...hole)
  }
  const order = earcut(points.flat(), starts)
  for (let i = 0; i < order.length; i += 3) {
    f.face(order.slice(i, i + 3).map(j => at(points[j], 0)), brick, brickFace)
  }
}

function reveal(f, outline, z, color) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    f.face([at(a, 0), at(b, 0), at(b, z), at(a, z)], color, 0, i === 0 ? 1 : 0.82)
  }
}

// Where two courses meet, only the step between their projections is visible.
// Omit that return on the lower course; the higher one owns it.
function hoop(f, inner, outer, front, colors, innerZ, outerZ) {
  for (let i = 0; i < inner.length - 1; i++) {
    const a = inner[i], b = inner[i + 1], c = outer[i], d = outer[i + 1]
    f.face([at(b, front), at(a, front), at(c, front), at(d, front)], colors[i % colors.length])
    if (innerZ != null) f.face([at(a, front), at(b, front), at(b, innerZ), at(a, innerZ)], colors[0], 0, 0.76)
    if (outerZ != null) f.face([at(d, front), at(c, front), at(c, outerZ), at(d, outerZ)], colors[0], 0, 1.02)
  }
}

function fan(f, rim, pivot, z, colors, kind = 0) {
  for (let i = 0; i < rim.length - 1; i++) {
    f.face([at(pivot, z), at(rim[i], z), at(rim[i + 1], z)], colors[i % colors.length], kind)
  }
}

function shell(f, ring, [height, slope], crest, holes) {
  const deck = z => height - slope * z
  const roof = { face: (points, ...paint) => f.face([...points].reverse(), ...paint) }
  const rim = roofCap(roof, ring, (_, z) => deck(z), 0x655c55)
  const bottom = ring.map(([x, z]) => [x, slab, z])
  f.face([...bottom].reverse(), shaded)
  for (let i = 1; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    f.face([bottom[i], bottom[j], rim[j], rim[i]], shaded, 0, i === 2 ? 0.86 : 0.94)
  }
  const copingBase = crest - 0.085
  wall(f, ring[1][0], copingBase, holes)
  // A narrow parapet follows the skew at both party walls.
  const strip = (z, y) => [0, 1].map(i => {
    const [x, frontZ] = ring[i], [rearX, rearZ] = ring[3 - i]
    return [x + (rearX - x) * (z - frontZ) / (rearZ - frontZ), y, z]
  })
  const a = strip(0, copingBase), b = strip(-0.27, copingBase)
  const heel = strip(-0.27, deck(-0.27))
  f.face([heel[1], heel[0], b[0], b[1]], shaded)
  f.face([rim[0], heel[0], b[0], a[0]], red)
  f.face([heel[1], rim[1], a[1], b[1]], red)
  const capOut = strip(0, crest).map(([x, y]) => [x, y, 0.155])
  const capIn = strip(-0.29, crest)
  const cap = [capOut[0], capOut[1], capIn[1], capIn[0]]
  f.face(cap, 0x866e60)
  const lower = cap.map(([x, , z]) => [x, copingBase, z])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([lower[i], lower[j], cap[j], cap[i]], 0x937868)
  }
}

// As in rowFrame.box, but only the visible faces of attached trim.
function trim(f, l, y, z, r, h, front, color, { bottom = true, right = true, top = true, left = true, back = false } = {}) {
  panel(f, l, y, r, h, front, color)
  if (back) panel(f, l, y, r, h, z, color, 0, 0.82)
  if (bottom) f.face([[l, y, front], [r, y, front], [r, y, z], [l, y, z]], color, 0, 0.56)
  if (right) f.face([[r, y, front], [r, h, front], [r, h, z], [r, y, z]], color, 0, 0.83)
  if (top) f.face([[r, h, front], [l, h, front], [l, h, z], [r, h, z]], color, 0, 1.06)
  if (left) f.face([[l, h, front], [l, y, front], [l, y, z], [l, h, z]], color, 0, 0.74)
}

function courses(f, w) {
  const course = (y, thickness, projection, color, splits = [[0, w]]) => {
    for (const [l, r] of splits) trim(f, l, y, -0.005, r, y + thickness, projection, color)
  }
  const between = openings => [0, ...openings.flatMap(([l, , r]) => [l, r]), w]
    .reduce((all, x, i, ends) => i % 2 ? [...all, [ends[i - 1], x]] : all, [])
  corniceBands(f, 1.68, w, 2.12, [
    [2.27, -0.02, 0.055, 0x9b7356],
    [2.45, -0.04, 0.13, buff],
    [2.55, -0.04, 0.17, tread],
  ])
  course(6.61, 0.069, 0.093, pale)
  course(6.53, 0.045, 0.048, red)
  course(8.46, 0.065, 0.034, 0xab7e62, between(middle))
  course(9.84, 0.069, 0.087, pale)
  course(9.77, 0.043, 0.039, red)
  course(11.74, 0.063, 0.037, 0xb38a72, between(upper))
}

function flatHead(f, [l, , r, h], deep) {
  const margin = deep ? 0.115 : 0.065
  corniceBands(f, l - margin, r + margin, h, deep ? [
    [h + 0.075, -0.03, 0.115, 0x8f664e],
    [h + 0.225, -0.04, 0.15, 0xaa8069],
    [h + 0.285, -0.04, 0.192, 0xc0987d],
    [h + 0.321, -0.04, 0.142, red],
  ] : [
    [h + 0.065, -0.03, 0.094, 0x9a6954],
    [h + 0.151, -0.04, 0.114, 0xb58164],
  ])
}

function hood(f, [l, , r, y], rise, pointed, carved = false) {
  const x = (l + r) / 2, half = (r - l) / 2
  const rim = curve(x, y, half, rise, pointed)
  const inner = curve(x, y, half + 0.04, rise + 0.04, pointed)
  const bead = curve(x, y, half + 0.087, rise + 0.087, pointed)
  const crown = curve(x, y, half + 0.195, rise + 0.195, pointed)
  const lip = curve(x, y, half + 0.226, rise + 0.226, pointed)
  hoop(f, rim, inner, 0.068, [0x865639], 0.006)
  hoop(f, inner, bead, 0.103, [pale, terracotta], 0.068)
  hoop(f, bead, crown, 0.131, [terracotta, 0xb87955, 0xad6848, terracotta], 0.103, 0.084)
  hoop(f, crown, lip, 0.084, [0x934d34], null, 0.015)
  if (carved) {
    const midway = curve(x, y, half + 0.137, rise + 0.137, pointed)
    for (let i = 1; i < midway.length; i += 2) {
      const [bx, by] = midway[i], a = Math.atan2(by - y, bx - x)
      const bead = (t, z) => [bx + 0.026 * Math.cos(t + a), by + 0.026 * Math.sin(t + a), z]
      const base = [0, 1, 2, 3].map(j => bead(j * Math.PI / 2, 0.132))
      for (let j = 0; j < 4; j++) f.face([base[j], base[(j + 1) % 4], [bx, by, 0.169]], 0xc58e64)
    }
  }
  return rim
}

function stringCourse(f, w) {
  // The arcade is cut through a projecting frieze, not painted onto it.
  const bottom = 12.88, top = 13.50, front = 0.18, count = 12, cell = w / count
  const bounds = [[0, bottom]]
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * cell, half = 0.123, spring = bottom + 0.16
    const arch = curve(x, spring, half, 0.147, false, 12).reverse()
    bounds.push([x - half, bottom], ...arch, [x + half, bottom])
    panel(f, x - half, bottom, x + half, spring, 0.007, 0x73482f)
    fan(f, [...arch].reverse(), [x, spring], 0.007, [0x73482f])
    f.box(x - 0.169, bottom - 0.087, 0.015, x - 0.123, bottom + 0.021, 0.155, red)
    f.box(x + 0.123, bottom - 0.087, 0.015, x + 0.169, bottom + 0.021, 0.155, red)
  }
  bounds.push([w, bottom], [w, top], [0, top])
  const order = earcut(bounds.flat())
  for (let i = 0; i < order.length; i += 3) {
    f.face(order.slice(i, i + 3).map(j => at(bounds[j], front)), terracotta)
  }
  for (let i = 0; i < bounds.length; i++) {
    const a = bounds[i], b = bounds[(i + 1) % bounds.length]
    f.face([at(b, front), at(a, front), at(a, 0), at(b, 0)], red, 0, 0.78)
  }
  corniceBands(f, 0, w, top, [
    [13.55, 0.005, 0.205, red],
    [13.62, 0.005, 0.23, terracotta],
    [13.69, 0.005, 0.13, red],
  ])
  // Alternating bonded brick noses give the upper band a stair-stepped profile.
  const teeth = 15, pitch = w / teeth
  for (let i = 0; i < teeth; i++) {
    const x = (i + 0.5) * pitch
    for (const [y, half, z, color] of [
      [13.85, 0.047, 0.151, red], [13.911, 0.079, 0.165, terracotta],
      [13.972, 0.111, 0.188, terracotta], [14.033, 0.144, 0.199, 0xb8714c],
    ]) trim(f, x - half, y, 0.007, x + half, y + 0.061, z, color, { top: y === 14.033 })
  }
  corniceBands(f, 0, w, 14.094, [
    [14.151, 0.005, 0.108, red], [14.205, 0.005, 0.146, terracotta],
    [14.281, 0.005, 0.073, brick], [14.36, 0.005, 0.13, 0xa17a64],
    [14.395, 0.005, 0.147, 0x755748],
  ])
}

function rod(f, a, b, radius, color, sides = 6) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i])
  const length = Math.hypot(dx, dy, dz), plan = Math.hypot(dx, dz)
  const u = plan > 0.00001 ? [-dz / plan, 0, dx / plan] : [1, 0, 0]
  const v = [(dy * u[2] - dz * u[1]) / length,
    (dz * u[0] - dx * u[2]) / length, (dx * u[1] - dy * u[0]) / length]
  const section = p => Array.from({ length: sides }, (_, i) => {
    const t = 2 * Math.PI * i / sides
    return p.map((n, j) => n + radius * (u[j] * Math.cos(t) + v[j] * Math.sin(t)))
  })
  const start = section(a), end = section(b)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    f.face([start[i], start[j], end[j], end[i]], color, 0, i < sides / 2 ? 1.03 : 0.84)
  }
  for (let i = 1; i < sides - 1; i++) {
    f.face([start[0], start[i + 1], start[i]], color)
    f.face([end[0], end[i], end[i + 1]], color)
  }
}

const handrail = Array.from({ length: 5 }, (_, k) => {
  const t = 2 * Math.PI * k / 5
  return [Math.cos(t), Math.sin(t)]
})
// The fine bars and curls retain the handrail section's normalized extents.
const filigree = [[1, 0], [handrail[2][0], handrail[1][1]], [handrail[2][0], handrail[4][1]]]

// The plane of the stair iron is vertical; adjacent stations share their
// tube sections so the small scrolls read continuously from an oblique view.
function railCurve(f, x, line, radius, color) {
  const profile = radius <= 0.014 ? filigree : handrail, sides = profile.length
  const rings = line.map(([y, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]
    const dy = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dy, dz)
    return profile.map(([dx, offset]) => {
      const m = radius * offset / len
      return [x + radius * dx, y - dz * m, z + dy * m]
    })
  })
  for (let i = 1; i < rings.length; i++) {
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides
      f.face([rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j]], color, 0, k > sides / 2 ? 0.84 : 1.02)
    }
  }
  const first = rings[0], last = rings.at(-1)
  for (let k = 1; k < sides - 1; k++) {
    f.face([first[0], first[k], first[k + 1]], color)
    f.face([last[0], last[k + 1], last[k]], color)
  }
}

function stairCurl(centerY, centerZ, radius, sign) {
  return ironScroll({ radius, segments: 12, start: sign * 0.76, sweep: sign * 7.25, taper: 0.84 },
    (cos, sin, r) => [centerY + r * cos, centerZ + 0.84 * r * sin])
}

function stoop(f) {
  const l = 0.145, r = 1.65, start = 1.03, risers = 14
  const run = 3.64 / (risers - 1), height = landing
  f.box(l, slab, -0.022, r, height - 0.065, start, buff)
  f.box(l, height - 0.065, -0.35, r, height, start + 0.041, tread)
  const foot = cappedSteps(f, {
    start, height, risers, run, bottom: slab, thickness: 0.043, nosing: 0.026,
    body: [l, r, buff], tread: [l - 0.012, r + 0.012, tread],
  })
  const top = z => height + 0.88 - (z - start) * height / (risers * run)
  for (const x of [l + 0.058, r - 0.058]) {
    for (const z of [0.23, start + 0.025, start + 1.16, start + 2.36, foot - 0.025]) {
      const stair = height * (1 - Math.max(0, Math.ceil((z - start) / run)) / risers)
      const y = top(Math.max(z, start))
      f.box(x - 0.039, stair, z - 0.036, x + 0.039, stair + 0.057, z + 0.036, iron)
      rod(f, [x, stair, z], [x, y + 0.045, z], 0.03, iron)
    }
    railCurve(f, x, [[top(start), 0.19], [top(start), start], [top(foot), foot], [top(foot) + 0.022, foot + 0.105]], 0.034, iron)
    railCurve(f, x, [[top(start) - 0.69, 0.21], [top(start) - 0.69, start],
      [top(foot) - 0.69, foot]], 0.017, iron)
    for (let i = 0; i < 11; i++) {
      const z = start + 0.13 + 0.315 * i, y = top(z)
      railCurve(f, x, [[y - 0.69, z], [y - 0.38, z], [y - 0.08, z + 0.015]], 0.0115, iron)
      const curls = [stairCurl(y - 0.23, z + 0.09, 0.125, -1), stairCurl(y - 0.53, z + 0.10, 0.119, 1)]
      for (const curl of curls) railCurve(f, x, curl, 0.011, iron)
    }
    railCurve(f, x, stairCurl(top(start) - 0.25, 0.62, 0.155, 1), 0.014, iron)
    railCurve(f, x, stairCurl(top(start) - 0.5, 0.67, 0.145, -1), 0.013, iron)
  }
  return foot
}

function spear(f, x, y, z, width, height) {
  const top = [x, y + height, z]
  const base = [[x - width, y, z], [x, y, z + width * 0.76],
    [x + width, y, z], [x, y, z - width * 0.76]]
  for (let i = 0; i < 4; i++) f.face([base[i], base[(i + 1) % 4], top], iron)
}

function fence(f, w, foot) {
  const l = 1.79, r = w - 0.085, z = foot - 0.12
  for (const y of [0.17, 0.92]) f.box(l, y, z - 0.019, r, y + 0.033, z + 0.019, iron)
  for (const x of [l + 0.019, 3.24, r - 0.019]) {
    f.box(x - 0.022, -0.10, z - 0.024, x + 0.022, 1.095, z + 0.024, iron)
    spear(f, x, 1.095, z, 0.036, 0.093)
  }
  for (let i = 0; i < 23; i++) {
    const x = l + 0.105 + i * (r - l - 0.21) / 22
    f.box(x - 0.009, -0.09, z - 0.011, x + 0.009, 1.055, z + 0.011, iron)
    spear(f, x, 1.055, z, 0.021, 0.073)
  }
}

function sashWindow(f, window, outline, type) {
  const [l, y, r, h] = window, z = -0.205
  reveal(f, outline, z - 0.03, type === 'cellar' ? buff : shaded)
  const jamb = 0.034, frame = type === 'cellar' ? 0x795f48 : 0x655046
  // Keep the tops of jambs and head rails under the arched fans.
  const archedHead = outline.length > 4
  for (const x of [l, r - jamb]) trim(f, x, y, z - 0.038, x + jamb, h, z + 0.028, frame,
    { bottom: false, right: x === l, top: archedHead, left: x !== l })
  for (const s of [y, h - jamb]) trim(f, l + jamb, s, z - 0.039, r - jamb, s + jamb, z + 0.029, frame,
    { bottom: s !== y, right: false, top: s === y || archedHead, left: false })
  dividedLight(f, l + jamb, y + jamb, r - jamb, h - jamb, z - 0.029, glass, {
    trim: sash, edges: false, bars: [{ rows: 2, z: z + 0.003, half: 0.024 }],
  })
  trim(f, l + jamb, (y + h) / 2 - 0.023, z - 0.027, r - jamb, (y + h) / 2 + 0.017, z + 0.018, sash,
    { left: false, right: false })
  if (type === 'cellar') {
    trim(f, l - 0.025, y - 0.038, -0.04, r + 0.025, y, 0.061, buff)
    for (let i = 1; i <= 6; i++) {
      const x = l + (r - l) * i / 7
      f.box(x - 0.011, y + 0.019, -0.037, x + 0.011, h - 0.02, -0.009, 0x5b4a37)
    }
    for (const s of [y + 0.24, h - 0.22]) f.box(l, s, -0.038, r, s + 0.022, 0.006, iron)
    return
  }
  const span = type === 'parlor' ? 0.085 : 0.047
  trim(f, l - span, y - 0.085, -0.09, r + span, y - 0.019, type === 'parlor' ? 0.15 : 0.11, pale)
  if (type === 'parlor') flatHead(f, window, true)
}

function curtains(f, [l, y, r, h], gathered) {
  const z = -0.221, mid = (y + h) / 2
  for (let i = 0; i < 7; i++) {
    const u = i / 7, v = (i + 0.92) / 7
    const x0 = r - 0.045 - 0.445 * u, x1 = r - 0.045 - 0.445 * v
    const z0 = z + 0.007 * (i % 2), z1 = z + 0.007 * ((i + 1) % 2)
    const color = [0xc3bdac, 0xa8a99c, 0xb6b4a7][i % 3]
    if (gathered) {
      const neck = u => r - 0.058 - 0.156 * u
      f.face([[x1, h - 0.073, z1], [neck(v), mid - 0.02, z1],
        [neck(u), mid - 0.02, z0], [x0, h - 0.073, z0]], color)
      f.face([[neck(v), mid - 0.02, z1], [r - 0.049 - 0.29 * v, y + 0.10, z1],
        [r - 0.049 - 0.29 * u, y + 0.10, z0], [neck(u), mid - 0.02, z0]], color)
    } else {
      f.face([[x1, mid + 0.08, z1], [x0, mid + 0.11, z0],
        [x0, h - 0.08, z0], [x1, h - 0.08, z1]], color)
      f.face([[x1 - 0.10, y + 0.10, z1], [x0 - 0.10, y + 0.10, z0],
        [x0 - 0.10, mid - 0.32, z0], [x1 - 0.10, mid - 0.32, z1]], color)
    }
  }
}

function guard(f, [l, y, r], parlorGuard) {
  const h = y + (parlorGuard ? 0.62 : 0.37), z = parlorGuard ? 0.095 : 0.046
  f.box(l - 0.027, h, z - 0.015, r + 0.027, h + 0.035, z + 0.015, iron)
  f.box(l - 0.027, y + 0.09, z - 0.012, r + 0.027, y + 0.114, z + 0.012, iron)
  for (let i = 0; i <= 6; i++) {
    const x = l + (r - l) * i / 6
    trim(f, x - 0.009, y + 0.08, z - 0.010, x + 0.009, h + 0.002, z + 0.010, iron, { back: true, top: false })
  }
}

function ac(f, x, y, paleCase) {
  const c = paleCase ? 0xa5a097 : 0x827d70
  f.box(x - 0.213, y + 0.03, -0.31, x + 0.213, y + 0.32, 0.21, c)
  trim(f, x - 0.181, y + 0.07, 0.207, x + 0.188, y + 0.264, 0.216, 0x625f56)
  for (let i = 0; i < 6; i++) {
    const h = y + 0.073 + 0.031 * i
    trim(f, x - 0.174, h, 0.215, x + 0.151, h + 0.010, 0.223, c)
  }
}

const entry = [0.244, landing, 1.543, 4.55]
const entryRise = 0.68

function entrance(f, outline) {
  const [l, y, r, spring] = entry, x = (l + r) / 2, half = (r - l) / 2
  const jamb = 0x8b634d, door = 0x524037
  const rear = -0.334, sill = y + 0.085
  reveal(f, outline, rear, jamb)
  const rim = curve(x, spring, half, entryRise, false)
  const molding = curve(x, spring, half + 0.067, entryRise + 0.067, false)
  const outer = curve(x, spring, half + 0.153, entryRise + 0.153, false)
  hoop(f, rim, molding, 0.084, [0x7e5943], -0.003, 0.048)
  hoop(f, molding, outer, 0.048, [0xa27a60, 0x956c52], null, 0.006)
  trim(f, l - 0.089, y + 0.035, -0.01, l, spring, 0.073, jamb)
  trim(f, r, y + 0.035, -0.01, r + 0.089, spring, 0.073, jamb)
  trim(f, l - 0.112, y + 0.02, -0.018, l, y + 0.21, 0.086, buff)
  trim(f, r, y + 0.02, -0.018, r + 0.112, y + 0.21, 0.086, buff)
  f.box(l, y, rear - 0.028, r, sill, 0.026, tread)
  panel(f, l, sill, r, spring, rear - 0.012, door)
  f.box(l, spring - 0.076, rear - 0.016, r, spring + 0.022, rear + 0.053, sash)
  fan(f, rim, [x, spring], rear, [0x2e3539, 0x374044, 0x344047], 9.375)
  const stop = curve(x, spring, half - 0.044, entryRise - 0.044, false)
  hoop(f, stop, rim, rear + 0.036, [sash], rear - 0.005, rear - 0.005)
  for (const i of [4, 8, 12, 16, 20]) {
    rod(f, [x, spring + 0.024, rear + 0.021], at(stop[i], rear + 0.021), 0.012, sash, 4)
  }
  for (const [a, b] of [[l + 0.025, x - 0.009], [x + 0.009, r - 0.025]]) {
    const u = a + 0.072, v = b - 0.072
    // Separate rails and stiles leave the dark glazing visibly recessed.
    for (const [left, right] of [[a, u], [v, b]]) {
      trim(f, left, sill, rear - 0.013, right, spring - 0.073, rear + 0.039, door)
    }
    trim(f, u, 3.115, rear - 0.016, v, 3.202, rear + 0.045, door)
    trim(f, u, 4.38, rear - 0.016, v, 4.46, rear + 0.045, door)
    panel(f, u, 3.202, v, 4.38, rear + 0.006, 0x30393d, 9.375)
    f.box(u + 0.03, sill + 0.079, rear + 0.006, v - 0.03, 2.983, rear + 0.026, 0x675043)
    trim(f, u + 0.073, sill + 0.123, rear + 0.025, v - 0.073, 2.939, rear + 0.039, door)
    const knob = b < x ? b - 0.044 : a + 0.044
    trim(f, knob - 0.017, 3.33, rear + 0.036, knob + 0.017, 3.47, rear + 0.053, 0x6f5b46)
    rod(f, [knob, 3.415, rear + 0.052], [knob, 3.415, rear + 0.095], 0.021, 0xa08559)
  }
  const lampX = 1.79, lampY = 4.20
  trim(f, lampX - 0.038, lampY + 0.10, -0.01, lampX + 0.038, lampY + 0.241, 0.061, iron)
  rod(f, [lampX, lampY + 0.21, 0.05], [lampX, lampY + 0.27, 0.172], 0.021, iron)
  f.box(lampX - 0.081, lampY + 0.20, 0.086, lampX + 0.081, lampY + 0.25, 0.245, iron)
  f.box(lampX - 0.051, lampY + 0.029, 0.111, lampX + 0.051, lampY + 0.199, 0.219, 0xb6a587)
  f.box(lampX - 0.062, lampY, 0.101, lampX + 0.062, lampY + 0.034, 0.229, iron)
  for (const dx of [-0.049, 0.049]) for (const z of [0.115, 0.22]) {
    rod(f, [lampX + dx * 0.8, lampY + 0.022, z], [lampX + dx * 1.25, lampY + 0.215, z], 0.009, iron, 4)
  }
  f.box(1.72, 3.44, 0.004, 1.826, 3.665, 0.04, 0xc6aa88)
  f.box(1.74, 3.549, 0.038, 1.807, 3.64, 0.052, 0x514b42)
}

function carvedFan(f, rim, [l, , r, y], pointed) {
  const x = (l + r) / 2, z = -0.175
  const colors = pointed ? [0x715f4e, 0x796452, 0x816c55] : [0x776250, 0x806e5a]
  fan(f, rim, [x, y], z, colors)
  for (let i = 2; i < rim.length - 1; i += 2) {
    const [px, py] = rim[i], base = [x + 0.155 * (px - x), y + 0.032, z + 0.009]
    const a = [x + 0.9 * (px - x) - 0.013, y + 0.9 * (py - y), z + 0.008]
    const b = [a[0] + 0.026, a[1], a[2]], peak = [(a[0] + b[0]) / 2, a[1], z + 0.047]
    f.face([base, b, peak], 0x8d7a64)
    f.face([base, peak, a], 0xb09879)
  }
  f.box(l, y - 0.035, z - 0.017, r, y + 0.026, z + 0.052, sash)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const ring = frontPlan(spec.ring)
  const midHoods = [0.52, 0.89, 0.52]
  const doorOpening = arched(entry, entryRise)
  const midOpenings = middle.map((window, i) => arched(window, midHoods[i], i === 1))
  const topOpenings = upper.map((window, i) => i === 1 ? arched(window, 0.48) : rect(window))
  shell(f, ring, [13.16702, -0.034284], 14.48, [doorOpening, ...cellar.map(rect),
    ...parlor.map(rect), ...midOpenings, ...topOpenings])
  courses(f, f.length)
  stringCourse(f, f.length)
  entrance(f, doorOpening)
  const foot = stoop(f)
  fence(f, f.length, foot)
  for (const window of cellar) sashWindow(f, window, rect(window), 'cellar')
  for (const [i, window] of parlor.entries()) {
    sashWindow(f, window, rect(window), 'parlor')
    curtains(f, window, i === 1)
    guard(f, window, true)
  }
  for (const [i, window] of middle.entries()) {
    sashWindow(f, window, midOpenings[i], 'upper')
    const rim = hood(f, window, midHoods[i], i === 1)
    carvedFan(f, rim, window, i === 1)
    guard(f, window, false)
  }
  for (const [i, window] of upper.entries()) {
    sashWindow(f, window, topOpenings[i], 'upper')
    if (i === 1) carvedFan(f, hood(f, window, 0.48, false, true), window, false)
    else flatHead(f, window, false)
    guard(f, window, false)
  }
  ac(f, axes[1], middle[1][1], false)
  ac(f, axes[1], upper[1][1], true)
}
