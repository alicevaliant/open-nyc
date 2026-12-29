import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { corniceBands } from './kit/cornice.js'

// 76 Pierrepont. +z projects toward the street, y=0 is the sidewalk.
const brick = 0xb25643, joint = 0xd18169, stone = 0x94604b, lip = 0xb37c5f
const shade = 0x674639, iron = 0x272529, ebony = 0x3c3534, wood = 0x653a29

function surface(face, outline, holes, toPoint, color, kind = 0) {
  const points = [...outline]
  const starts = holes.map((loop) => points.push(...loop) - loop.length)
  const ids = earcut(points.flat(), starts)
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i, i + 3).map((k) => toPoint(points[k])), color, kind)
}

function shell({ length: w, face }, { ring, fit }) {
  const scale = TILE / 4096
  const [[ax, az], [bx, bz]] = ring
  const u = (bx - ax) * scale / w, v = (bz - az) * scale / w
  const [, , C, D, E, F, G, H, I] = ring.map(([x, z]) => [
    ((x - ax) * u + (z - az) * v) * scale,
    ((x - ax) * v - (z - az) * u) * scale,
  ])
  const at = ([x, d], y) => [x, y, -d]
  const wall = (a, b, h, k = h, base = -0.65) =>
    face([at(a, base), at(b, base), at(b, k), at(a, h)], 0x98604e, 0, 0.83)
  let left, right, height
  for (const [d, h] of fit.main.profile) {
    const l = [I[0] * d / I[1], d], r = [w + (C[0] - w) * d / C[1], d]
    if (left) {
      wall(left, l, height, h)
      wall(right, r, height, h)
      face([at(left, height), at(right, height), at(r, h), at(l, h)], 0x797579, 5)
    }
    left = l
    right = r
    height = h
  }
  // Above the irregular garden end the high ridge gives way first to a
  // shallow pair of terraces, then to a very low, short projecting tail.
  const a = fit.rearLeft.height, b = fit.rearRight.height, low = fit.tail.height
  const P = [D[0], left[1]]
  const t = (17.8 - I[1]) / (H[1] - I[1])
  const Q = [I[0] + t * (H[0] - I[0]), 17.8]
  const roof = (loop, y) => surface(face, loop, [], (p) => at(p, y), 0x928783, 5)
  roof([left, P, D, E, F, Q, I], a)
  roof([P, right, C, D], b)
  roof([Q, F, G, H], low)
  wall(left, P, height, height, a)
  wall(P, right, height, height, b)
  wall(P, D, a, a, b)
  wall(F, Q, a, a, low)
  for (const [p, q] of [[right, C], [C, D]]) wall(p, q, b)
  for (const [p, q] of [[D, E], [E, F], [Q, I], [I, left]]) wall(p, q, a)
  for (const [p, q] of [[F, G], [G, H], [H, Q]]) wall(p, q, low)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function rect(l, y, r, h) {
  return [[l, y], [l, h], [r, h], [r, y]]
}

function arch(x, y, r, rise = r) {
  return Array.from({ length: 17 }, (_, i) => {
    const t = Math.PI * i / 16
    return [x - r * Math.cos(t), y + rise * Math.sin(t)]
  })
}

function reveal({ face }, hole, start, end, color) {
  let a = hole.at(-1)
  for (const b of hole) {
    face([[...a, start], [...b, start], [...b, end], [...a, end]], color, 0, 0.67)
    a = b
  }
}

const lights = []
function light(x, y, w, h, type, warm = false) {
  const l = x - w / 2, r = x + w / 2
  lights.push({ x, y, l, r, h, type, warm, hole: rect(l, y, r, h) })
}
for (const x of [5.19, 7.64]) {
  light(x, 0.06, 1.28, 2.16, 'basement')
  light(x, 3.08, 1.18, 5.79, 'parlor', true)
  light(x, 7.18, 1.13, 9.42, 'upper', x < 6)
  light(x, 10.5, 1.11, 12.55, 'upper')
}
light(2, 10.47, 2.18, 12.57, 'triplet')
for (const x of [2, 5.19, 7.64]) light(x, 13.2, 0.86, 14.45, 'attic', x === 2)
for (const y of [1.32, 8.21, 11.58, 13.22]) light(6.44, y, 0.64, y + 0.42, 'small')
light(3.17, 13.22, 0.6, 13.62, 'small')

const fan = arch(2, 5.06, 0.83)
const entry = [[1.17, 2.7], ...fan, [2.83, 2.7]]
function masonry(f, height) {
  const w = f.length
  const base = lights.filter((p) => p.h < 2.65).map((p) => p.hole)
  const upper = lights.filter((p) => p.h > 2.65).map((p) => p.hole)
  const wall = ([x, y]) => [x, y, 0]
  surface(f.face, rect(0, -0.65, w, 2.65), base, wall, stone)
  surface(f.face, rect(0, 2.65, w, height), [entry, ...upper], wall, brick)
  surface(f.face, rect(0.68, 2.68, 3.32, 6.27), [entry], ([x, y]) => [x, y, 0.03], shade)
  // Thin bed joints stop at both reveals and the portico surround.
  for (let i = 0; i < 150; i++) {
    const y = 2.81 + 0.078 * i
    const cuts = y < 10.01 ? [0, 0.68, 3.32, w] : [0, w]
    for (const bay of lights) if (y >= bay.y && y <= bay.h) cuts.push(bay.l, bay.r)
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      panel(f, l, y - 0.006, r, y + 0.006, 0.008, joint)
      for (let x = (i % 9) * 0.22; x < r - 0.13; x += 1.98) {
        if (x < l + 0.13) continue
        panel(f, x, y + 0.006, x + 0.013, y + 0.072, 0.008, joint)
      }
    }
  }
  f.box(0, 2.16, -0.02, w, 2.66, 0.055, stone)
  f.box(0, 2.66, -0.03, w, 2.7, 0.088, lip)
  for (let x = 3.9; x < w; x += 1.31) panel(f, x, 2.16, x + 0.011, 2.66, 0.062, shade)
}

function sash(f, l, y, r, h, z, warm) {
  const { box } = f
  const mid = (y + h) / 2
  const glass = warm ? 0xc39669 : 0x637786, kind = warm ? 9.25 : 9.375
  panel(f, l, y, r, mid, z, glass, kind)
  panel(f, l, mid, r, h, z + 0.036, glass, kind)
  for (const x of [l, r - 0.055]) box(x, y, z - 0.01, x + 0.055, h, z + 0.08, iron)
  for (const t of [y, mid - 0.03, h - 0.06])
    box(l + 0.05, t, z - 0.01, r - 0.05, t + 0.06, z + 0.09, iron)
}

function windowBay(f, { x, l, y, r, h, type, warm, hole }) {
  const { box } = f
  reveal(f, hole, 0, -0.2, y < 3 ? stone : shade)
  if (type === 'small') {
    panel(f, l, y, r, h, -0.16, 0x4c5456, 9.375)
    for (let i = 0; i <= 3; i++) {
      const a = l + 0.015 + (r - l - 0.03) * i / 3
      box(a - 0.013, y, -0.17, a + 0.013, h, -0.09, 0xc7b69f)
    }
    for (const t of [y, y + 0.2, h - 0.024]) box(l, t, -0.17, r, t + 0.024, -0.085, 0xc7b69f)
    return
  }
  const divisions = type === 'triplet' ? [l, x - 0.54, x + 0.54, r] : [l, r]
  for (let i = 1; i < divisions.length; i++) sash(f, divisions[i - 1], y, divisions[i], h, -0.18, warm)
  if (type === 'basement') {
    for (let i = 1; i <= 10; i++) {
      const a = l + i * (r - l) / 11
      box(a, y, -0.046, a + 0.024, h, -0.01, iron)
    }
    for (const t of [0.42, 1.19, 1.93]) box(l, t, -0.05, r, t + 0.034, 0.005, iron)
    return
  }
  if (x > 7 && (type === 'upper' || type === 'attic')) {
    for (let i = 1; i <= 4; i++) box(l, y + i * 0.088, 0.027, r, y + i * 0.088 + 0.017, 0.05, iron)
    for (const a of [x - 0.28, x + 0.28]) box(a, y - 0.01, 0.023, a + 0.019, y + 0.38, 0.055, iron)
  }
  if (type === 'attic') {
    box(l - 0.065, y - 0.075, -0.01, r + 0.065, y, 0.098, stone)
    return
  }
  box(l - 0.19, y - 0.11, -0.02, r + 0.19, y, 0.18, stone)
  box(l - 0.22, y - 0.06, -0.01, r + 0.22, y, 0.22, lip)
  box(l - 0.13, h, -0.02, r + 0.13, h + 0.28, 0.081, stone)
  box(l - 0.2, h + 0.28, -0.03, r + 0.2, h + 0.38, 0.151, shade)
  box(l - 0.24, h + 0.38, -0.01, r + 0.24, h + 0.46, 0.218, stone)
  for (const a of [l - 0.14, r]) {
    box(a, y - 0.25, -0.03, a + 0.14, y - 0.11, 0.11, stone)
    box(a - 0.025, h + 0.16, -0.01, a + 0.165, h + 0.27, 0.126, lip)
    if (type === 'parlor') {
      box(a, h - 0.41, -0.02, a + 0.14, h + 0.16, 0.123, stone)
      for (const t of [-0.4, -0.23, 0.02]) box(a - 0.01, h + t, 0.087, a + 0.15, h + t + 0.09, 0.177, shade)
    }
  }
}

// Turn a sequence of (height, radius) pairs about a vertical axis.
function turned({ face }, x, z, profile, color, count) {
  const section = (i) => {
    const t = i * Math.PI * 2 / count
    return profile.map(([y, r]) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r])
  }
  for (let i = 0; i < count; i++) {
    const a = section(i), b = section(i + 1)
    for (let j = 1; j < a.length; j++)
      face([a[j - 1], b[j - 1], b[j], a[j]], color, 0, 0.85 + 0.14 * Math.sin(2 * Math.PI * i / count))
  }
}

function doorway(f) {
  const { face, box } = f
  reveal(f, entry, -0.27, 0.1, shade)
  const outer = arch(2, 5.06, 0.99), inset = arch(2, 5.06, 0.7)
  const top = (p) => [...p, 0.1]
  for (let i = 1; i < fan.length; i++) {
    const a = fan[i - 1], b = fan[i], c = outer[i], d = outer[i - 1]
    face([top(a), top(b), top(c), top(d)], stone)
    face([[...c, 0], [...d, 0], top(d), top(c)], shade)
    face([[...a, -0.21], [...b, -0.21], [...inset[i], -0.21], [...inset[i - 1], -0.21]], wood)
    face([[...inset[i], -0.21], [...inset[i], -0.23], [...inset[i - 1], -0.23], [...inset[i - 1], -0.21]], shade)
    face([[2, 5.06, -0.23], [...inset[i - 1], -0.23], [...inset[i], -0.23]], 0xbda17e, 9.25)
  }
  box(1.91, 5.86, -0.02, 2.09, 6.14, 0.153, lip)
  panel(f, 1.17, 2.7, 2.83, 5.06, -0.26, wood)
  box(1.94, 2.7, -0.268, 2.06, 5.83, -0.16, wood)
  box(1.17, 5.01, -0.27, 2.83, 5.13, -0.164, wood)
  for (const s of [-1, 1]) {
    const x = 2 + s * 0.41, a = 2 + s * 0.91
    box(a - 0.08, 2.69, -0.02, a + 0.08, 5.06, 0.1, stone)
    box(a - 0.12, 4.99, -0.025, a + 0.12, 5.09, 0.142, lip)
    box(x - 0.3, 2.87, -0.265, x + 0.3, 3.65, -0.204, 0x44271e)
    box(x - 0.24, 2.93, -0.207, x + 0.24, 3.59, -0.17, wood)
    box(x - 0.17, 3, -0.177, x + 0.17, 3.52, -0.147, 0x754536)
    box(x - 0.3, 3.79, -0.265, x + 0.3, 4.95, -0.216, 0x412922)
    panel(f, x - 0.236, 3.86, x + 0.236, 4.88, -0.209, 0xc2986e, 9.25)
    const knob = 2 + s * 0.082
    box(knob - 0.024, 3.62, -0.27, knob + 0.024, 3.86, -0.104, 0xaa8355)
  }
}

function portico(f) {
  const { box, face } = f
  for (const x of [0.77, 3.23]) {
    box(x - 0.217, 2.585, 0, x + 0.217, 3.34, 1.03, stone)
    box(x - 0.25, 3.34, -0.02, x + 0.25, 3.45, 1.071, lip)
    box(x - 0.157, 3.45, -0.02, x + 0.157, 6.19, 0.175, stone)
    turned(f, x, 0.82, [[3.45, 0.212], [3.52, 0.212], [3.565, 0.172], [5.93, 0.147],
      [5.97, 0.196], [6.09, 0.196], [6.16, 0.232]], stone, 12)
    box(x - 0.242, 6.16, -0.01, x + 0.242, 6.25, 1.07, lip)
  }
  for (const [y, h, w, z, color] of [
    [6.25, 6.32, 1.46, 1.05, shade], [6.32, 6.56, 1.42, 1.01, stone],
    [6.56, 6.64, 1.51, 1.12, lip], [6.64, 6.79, 1.52, 1.13, stone],
    [6.79, 6.93, 1.61, 1.24, lip], [6.93, 6.98, 1.65, 1.27, ebony],
    [6.98, 7.24, 1.31, 1.06, ebony], [9.53, 9.72, 1.32, 1.07, ebony],
    [9.72, 9.84, 1.43, 1.17, iron], [9.84, 9.93, 1.54, 1.26, ebony],
    [9.93, 9.99, 1.58, 1.31, iron],
  ]) box(2 - w, y, -0.01, 2 + w, h, z, color)
  for (let i = 0; i < 10; i++) {
    const x = 0.57 + i * 0.307
    box(x, 6.66, 1.11, x + 0.099, 6.79, 1.211, shade)
  }
  // Two lights across the face; glazed returns terminate against the brick.
  for (const x of [0.69, 1.91, 3.13]) box(x, 7.24, 0.832, x + 0.18, 9.53, 1.071, ebony)
  for (const x of [0.87, 2.09]) {
    sash(f, x, 7.24, x + 1.04, 9.53, 0.948, x < 1)
    box(x, 7.043, 1.053, x + 1.04, 7.19, 1.074, iron)
  }
  for (const side of [-1, 1]) {
    const x = 2 + side * 1.256
    face([[x, 7.24, 0], [x, 9.53, 0], [x, 9.53, 0.85], [x, 7.24, 0.85]], 0x485366, 9.375)
    box(x - 0.065, 7.24, 0, x + 0.065, 9.53, 0.11, ebony)
    box(x - 0.057, 8.36, 0.106, x + 0.057, 8.425, 0.842, iron)
  }
}

function cornice(f) {
  const { length: w, box } = f
  let l = 0
  for (const x of [2, 5.19, 7.64, w + 0.43]) {
    box(l, 13.73, -0.02, x - 0.43, 14.45, 0.056, ebony)
    box(l, 13.78, 0.046, x - 0.43, 13.84, 0.107, iron)
    l = x + 0.43
  }
  corniceBands(f, 0, w, 14.45, [
    [14.58, -0.01, 0.14, iron],
    [15.12, -0.02, 0.09, ebony],
    [15.29, -0.025, 0.33, iron],
    [15.49, -0.04, 0.395, ebony],
    [15.6, -0.08, 0.48, iron],
  ])
  for (let i = 0; i < 20; i++) {
    const x = 0.09 + i * (w - 0.31) / 19
    box(x, 14.84, 0.05, x + 0.127, 15.12, 0.291, iron)
    box(x, 14.69, 0.054, x + 0.127, 14.84, 0.191, ebony)
  }
  box(w - 0.1, 0, 0.01, w - 0.02, 14.69, 0.12, iron)
}

function banister(f, x) {
  const { face, box } = f
  // Swept cap, continuous across the flat intermediate landing. Coordinates
  // along the sweep are (projection, height above the sidewalk).
  const path = [[1.03, 3.43], [1.18, 3.4], [1.31, 3.28], [1.39, 3.1], [2.2, 2.45],
    [2.32, 2.41], [2.79, 2.41], [2.91, 2.375], [4.13, 1.5], [4.28, 1.46], [4.4, 1.46]]
  const profile = [[-0.115, -0.19], [-0.115, -0.122], [-0.155, -0.102], [-0.155, -0.046],
    [-0.124, 0], [0.124, 0], [0.155, -0.046], [0.155, -0.102], [0.115, -0.122], [0.115, -0.19]]
  let prev
  for (const [z, y] of path) {
    const row = profile.map(([a, b]) => [x + a, y + b, z])
    if (prev) for (let i = 0; i < row.length; i++) {
      const j = (i + 1) % row.length
      face([row[i], prev[i], prev[j], row[j]], i === 4 ? lip : i % 2 ? shade : stone)
    }
    prev = row
  }
  // Turned uprights meet the sloped underside instead of using one height.
  for (const z of [1.24, 1.47, 1.7, 1.93, 2.16, 2.4, 2.63, 2.86, 3.09, 3.32, 3.55, 3.78, 4.01, 4.24]) {
    const i = path.findIndex((p) => p[0] >= z)
    const [a, b] = path[i - 1], [c, d] = path[i]
    const h = b + (d - b) * (z - a) / (c - a) - 0.147
    const y = stairs.findLast((s) => s.z >= z).y
    const mid = (y + h) / 2
    turned(f, x, z, [[y, 0.087], [y + 0.08, 0.087], [mid, 0.039], [mid + 0.08, 0.083],
      [h - 0.074, 0.05], [h, 0.076]], lip, 6)
  }
  box(x - 0.258, -0.21, 4.21, x + 0.258, 1.362, 4.726, stone)
  for (const [y, h, r, color] of [[0, 0.21, 0.29, shade], [1.362, 1.427, 0.28, shade],
    [1.427, 1.5, 0.316, lip], [1.5, 1.556, 0.34, stone]])
    box(x - r, y, 4.468 - r, x + r, h, 4.468 + r, color)
  turned(f, x, 4.468, [[1.556, 0.269], [1.603, 0.244], [1.636, 0.107], [1.678, 0.038]], lip, 10)
  box(x - 0.04, 1.637, 4.428, x + 0.04, 1.683, 4.508, stone)
}

const stairs = Array.from({ length: 14 }, (_, i) => ({
  z: 4.62 - i * 0.246 - (i >= 8 ? 0.41 : 0), y: (i + 1) * 0.19,
}))
function stoop(f) {
  const { face, box } = f
  const edge = stairs.at(-1).z
  for (let i = 0; i < stairs.length - 1; i++) {
    const { y, z } = stairs[i], back = stairs[i + 1].z
    box(0.61, -0.22, back, 3.39, y - 0.058, z, stone)
    box(0.57, y - 0.058, back, 3.43, y, z + 0.036, lip)
  }
  // Barrel under the portico; both arch faces are open to the court.
  const archway = [[0.105, -0.18], ...arch(edge / 2, 1.54, edge / 2 - 0.105, 0.61), [edge - 0.105, -0.18]]
  for (const x of [0.61, 3.39])
    surface(face, rect(0, -0.22, edge, 2.598), [archway], ([z, y]) => [x, y, z], stone)
  for (let i = 1; i < archway.length; i++) {
    const [a, b] = archway[i - 1], [c, d] = archway[i]
    face([[0.61, b, a], [3.39, b, a], [3.39, d, c], [0.61, d, c]], shade, 0, 0.63)
  }
  panel(f, 0.61, 2.47, 3.39, 2.598, edge, stone)
  box(0.57, 2.598, 0, 3.43, 2.66, edge + 0.036, lip)
  box(1.1, 2.66, -0.29, 2.9, 2.703, 0.157, shade)
  for (const x of [0.77, 3.23]) banister(f, x)
  // The low area fence returns at the upper stair. Leave the stair clear.
  for (const y of [0.09, 0.91]) {
    box(3.56, y, 3.59, 8.64, y + 0.03, 3.63, iron)
    box(3.58, y, 0.1, 3.62, y + 0.03, 3.59, iron)
  }
  for (let i = 0; i <= 32; i++) {
    const x = 3.56 + i * 0.158
    box(x, 0, 3.597, x + 0.022, 0.946, 3.621, iron)
    if (i < 22) box(3.587, 0, 0.12 + i * 0.16, 3.609, 0.946, 0.145 + i * 0.16, iron)
  }
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  masonry(f, spec.fit.main.profile[0][1])
  for (const bay of lights) windowBay(f, bay)
  cornice(f)
  doorway(f)
  portico(f)
  stoop(f)
}
