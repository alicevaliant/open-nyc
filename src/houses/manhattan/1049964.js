import earcut from 'earcut'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'

function sheet({ face }, outline, holes, z, color, kind = 0) {
  const points = outline.slice(), cuts = []
  for (const loop of holes) {
    cuts.push(points.length)
    points.push(...loop)
  }
  const idx = earcut(points.flat(), cuts)
  for (let i = 0; i < idx.length; i += 3) {
    face(idx.slice(i, i + 3).map(j => [...points[j], z]), color, kind)
  }
}

function opening(f, holes, loop, depth, color, kind) {
  holes.push(loop)
  sheet(f, loop, [], -depth, color, kind)
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length]
    f.face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], shade)
  }
}

// Positive z faces the street. Make the two planes meet on the skew ridge
// and retain the small returns to the lot outline outside the measured eaves.
function nave(f, ring, { eaves, ridge, slope }) {
  const { face, length: w } = f, [[a, b], [c, d]] = ring
  const k = w / ((c - a) ** 2 + (d - b) ** 2)
  const point = ([x, z], h) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * k, h,
    ((z - b) * (c - a) - (x - a) * (d - b)) * k,
  ]
  const [L, R, D, C, B, A] = ring.map((p, i) => point(p, eaves[i === 1 || i === 2 ? 1 : 0]))
  const at = (p, y) => [p[0], y, p[2]]
  const rear = (x, h) => [x, h, C[2] + (D[2] - C[2]) * (x - C[0]) / (D[0] - C[0])]
  const [peak, drift, height] = ridge
  const section = (x, pt) => [pt(x - (height - eaves[0]) / slope, eaves[0]),
    pt(x, height), pt(x + (height - eaves[1]) / slope, eaves[1])]
  const [l, m, r] = section(peak, (x, h) => [x, h, 0])
  const [j, t, k2] = section(peak + drift, rear)
  for (const [p, q] of [[R, D], [C, B], [B, A], [A, L]])
    face([at(p, -0.65), at(q, -0.65), q, p], brick)
  face([at(C, -0.65), at(D, -0.65), D, C], brick)
  face([j, t, k2], brick)
  face([l, m, t, j], slate, 5, 0.85)
  face([m, r, k2, t], slate, 5)
  face([r, R, D, k2], slate, 5)
  face([L, l, B, A], slate, 5)
  face([l, j, C, B], slate, 5)
  return [at(L, -0.65), at(R, -0.65), R, r, m, l, L].map(p => p.slice(0, 2))
}

const brick = 0xb19c86, shade = 0x867971, slate = 0x565660, stone = 0xe3dac9,
  pale = 0xfff5e4, bone = 0xd2c6b6, glass = 0x344057, oak = 0x8d302e, iron = 0x43383a

// Shift a drawing plane toward the street without changing local glass coordinates.
function forward(f, z) {
  return {
    face: (points, ...args) => f.face(points.map(([x, h, d]) => [x, h, d + z]), ...args),
    box: (l, b, near, r, t, far, ...args) => f.box(l, b, near + z, r, t, far + z, ...args),
  }
}

const rect = (l, b, r, t) => [[l, b], [r, b], [r, t], [l, t]]
const radial = (x, y, r, a) => [x + r * Math.sin(a), y + r * Math.cos(a)]
const circle = (x, y, r, n) => Array.from({ length: n }, (_, i) => radial(x, y, r, 2 * Math.PI * i / n))

function strip({ face }, a, b, z, color, loop = false) {
  for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
    const j = (i + 1) % a.length
    face([[...a[i], z], [...a[j], z], [...b[j], z], [...b[i], z]], color)
  }
}

function bar({ face }, [x, y], [u, v], w, z, color) {
  const k = w * 0.5 / Math.hypot(u - x, v - y), dx = (v - y) * k, dy = (x - u) * k
  face([[x - dx, y - dy, z], [u - dx, v - dy, z], [u + dx, v + dy, z], [x + dx, y + dy, z]], color)
}

function rose(f, holes, x, y, r, large) {
  const ring = (radius, n = 36) => circle(x, y, radius, n)
  opening(f, holes, ring(r), 0.23, glass, 9.375)
  roundel(f, { x, y, segments: 36, clockwise: true }, ({ band }, i) => {
    // Smooth surround high on the nave, radially cut stone on the west wheel.
    const rim = large ? r + 0.18 : r + 0.11
    band(r, 0, r, 0.07, bone)
    band(r, 0.07, rim, 0.07, large || i % 2 ? pale : bone)
    band(rim, 0.07, rim, 0, bone)
  })
  strip(f, ring(r - 0.08), ring(r), -0.154, shade, true)
  if (!large) {
    for (const p of ring(r, 12)) bar(f, [x, y], p, 0.05, -0.18, 0x968470)
    return
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3
    const p = (a, radius) => radial(x, y, radius, a)
    bar(f, p(angle, r), p(angle + 2 * Math.PI / 3, r), 0.095, -0.084 - i * 0.004, 0xa48a71)
    for (const side of [-1, 1]) {
      const [cx, cy] = p(angle + side * 0.29, r - 0.31)
      strip(f, circle(cx, cy, 0.182, 12), circle(cx, cy, 0.226, 12), -0.148, shade, true)
    }
    bar(f, p(angle, 0.14), p(angle, 0.56), 0.038, -0.124, bone)
  }
  for (const radius of [0.16, 0.55]) strip(f, ring(radius), ring(radius + 0.04), -0.115, bone, true)
}

function lancet(x, b, spring, width, rise) {
  const arc = [[x - width, b]]
  for (let i = -12; i <= 12; i++) {
    const t = Math.abs(i / 12)
    arc.push([x + Math.sign(i) * width * t * (2 - t), spring + rise * (1 - t ** 1.3)])
  }
  arc.push([x + width, b])
  return arc
}

// Sweep the moulding around the same pointed opening as the cut in the wall.
// Each course ends at [outward offset, projection, material].
function moulding({ face }, curve, [offset, z], courses) {
  let edge = curve(offset)
  for (const [width, depth, color] of courses) {
    const next = curve(width)
    for (let i = 1; i < edge.length; i++) {
      face([[...edge[i - 1], z], [...edge[i], z], [...next[i], depth], [...next[i - 1], depth]], color)
    }
    edge = next
    z = depth
  }
  return edge
}

function fanlight(f, x, y) {
  // A red six-point frame and small pale cross, unlike the vertical lights
  // above the main doors. The tree hides the bottom of the second triangle.
  const pts = circle(x, y, 0.53, 6)
  for (let i = 0; i < pts.length; i++) {
    traceryBar(f, pts[i], pts[(i + 2) % 6], 0.107, 0.06 + i * 0.004, oak, { back: 0, shade: 0x602626 })
  }
  f.box(x - 0.027, y - 0.2, 0, x + 0.027, y + 0.17, 0.04, bone)
  f.box(x - 0.123, y - 0.005, 0, x + 0.123, y + 0.048, 0.05, bone)
}

function portal(f, holes, x, shoulder, r, rise, main) {
  const curve = (a) => lancet(x, 0.09, shoulder, r + a, rise + a)
  sheet(f, curve(0), [], -0.38, main ? oak : shade)
  holes.push(moulding(f, curve, [0, -0.38], [
    [0, -0.25, shade], [0.068, -0.23, bone], [0.068, -0.15, 0xab9c8b],
    [0.14, -0.125, stone], [0.14, -0.046, 0xc3b6a5], [0.225, 0, pale],
  ]))
  const inset = forward(f, -0.36)
  const t = shoulder - 0.05
  const glassRadius = r - 0.05, glassRise = rise - 0.1
  sheet(inset, lancet(x, t, shoulder, glassRadius, glassRise), [], 0, iron, 9.375)
  if (main) {
    for (const i of [-3, -1, 1, 3]) {
      const dx = i * glassRadius / 5
      const u = 1 - Math.sqrt(1 - Math.abs(dx) / glassRadius)
      const top = shoulder + glassRise * (1 - u ** 1.3)
      inset.box(x + dx - 0.04, t, 0, x + dx + 0.04, top, 0.068, oak)
    }
  } else fanlight(inset, x, shoulder + 0.57)
  inset.box(x - r, t - 0.08, 0, x + r, t + 0.04, 0.074, oak)
  for (const a of [x - r, x]) {
    inset.box(a + 0.016, 0.1, -0.01, a + r - 0.016, t - 0.1, 0.034, oak)
    if (main) inset.box(a + 0.1, 1.48, 0.03, a + r - 0.1, 1.61, 0.082, 0x712928)
    for (const y of [0.26, t - 0.34]) inset.box(a + 0.1, y, 0.03, a + r - 0.1, y + 0.06, 0.072, 0xb34b3d)
    for (const u of [a + 0.1, a + r - 0.16]) inset.box(u, 0.32, 0.03, u + 0.06, t - 0.34, 0.07, 0x692727)
  }
  f.box(x - r - 0.23, -0.15, -0.4, x + r + 0.23, 0.09, 0.17, bone)
}

function block(f, loop, z, depth, holes) {
  sheet(f, loop, holes, z, stone)
  sheet(f, loop, [], z - depth, shade)
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length]
    f.face([[...a, z], [...b, z], [...b, z - depth], [...a, z - depth]], bone)
  }
}

function shaft({ face }, x, z, radius, bottom, top) {
  const pts = circle(x, z, radius, 10)
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length]
    face([[a, bottom, b], [c, bottom, d], [c, top, d], [a, top, b]], stone, 0, 0.87 + Math.cos(i * 0.628) * 0.14)
    face([[a, top, b], [c, top, d], [x, top, z]], pale)
  }
}

function belfry(f, { spire }) {
  const loop = [], { length: w, box, face } = f, front = forward(f, 0.88)
  const l = 8.42, x = (l + w) / 2
  // Keep the outer stone point at 3.72 m above grade.
  portal(front, loop, x, 2.08, 0.97, 1.415, false)
  const crown = circle(x, 7.57, 0.59, 24)
  const light = [[x - 0.59, 4.94], ...crown.slice(18), ...crown.slice(0, 7), [x + 0.59, 4.94]]
  opening(front, loop, light, 0.22, glass, 9.375)
  for (const side of [-1, 1]) for (let i = 0; i < 15; i++) {
    const offset = i * 0.278 - 1.17
    const line = (d) => [x + side * (d - offset - 0.59), 4.94 + d]
    bar(front, line(Math.max(0, offset)), line(Math.min(2.65, offset + 1.18)), 0.018, side * 0.02 - 0.12, 0xb1a492)
  }
  front.box(x - 0.72, 4.72, -0.02, x + 0.72, 4.94, 0.16, bone)
  for (const a of [l, w - 0.38]) {
    front.box(a, -0.46, -0.03, a + 0.37, 4.84, 0.32, bone)
    front.box(a, 4.84, -0.02, a + 0.37, 5.3, 0.19, pale)
  }
  for (const [a, b] of [[l, x - 0.59], [x + 0.59, w]]) {
    for (const y of [7.02, 7.53]) front.box(a, y, -0.02, b, y + 0.09, 0.104, bone)
  }
  for (const [y, h, p] of [[10.51, 0.12, 0.29], [10.63, 0.5, 0.08], [11.13, 0.14, 0.32], [14.1, 0.17, 0.15], [16.98, 0.17, 0.22]])
    box(l - p * 0.35, y, -2.08, w + p * 0.35, y + h, 0.88 + p, pale)
  for (let i = 0; i < 6; i++) {
    const u = l + 0.25 + i * 0.48
    front.box(u - 0.05, 10.3, 0, u + 0.05, 10.51, 0.21, bone)
    strip(front, circle(u, 10.88, 0.102, 4), circle(u, 10.88, 0.16, 4), 0.103, shade, true)
    for (const s of [-1, 1]) bar(front, [u - 0.24 * s, 9.88], [u, 10.26], 0.07, 0.064, bone)
  }
  for (const a of [x - 0.55, x + 0.55]) {
    opening(front, loop, rect(a - 0.32, 11.27, a + 0.32, 13.86), 0.32, iron, 0)
    for (let i = 0; i < 8; i++) {
      const h = 11.34 + i * 0.32
      front.box(a - 0.32, h, -0.32, a + 0.32, h + 0.096, 0.055, 0x655854)
    }
  }
  const ornament = lancet(x, 14.28, 14.36, 0.85, 1.58)
  opening(front, loop, ornament, 0.09, bone, 0)
  strip(front, ornament, lancet(x, 14.28, 14.36, 1.02, 1.81), 0.046, pale)
  block(f, rect(l, -0.5, w, 17.14), 0.88, 2.93, loop)
  for (const u of [l + 0.23, w - 0.23]) for (const z of [0.84, -1.93]) {
    shaft(f, u, z, 0.274, 11.27, 17.18)
    for (const y of [14.1, 17.15]) shaft(f, u, z, 0.35, y, y + 0.14)
  }
  const base = rect(l, -2.05, w, 0.88)
  for (let i = 0; i < 4; i++) {
    const [a, b] = base[i], [c, d] = base[(i + 1) % 4]
    face([[a, 17.15, b], [c, 17.15, d], [x, spire, -0.58]], 0x76968d, 5, [0.8, 0.94, 1.08, 0.91][i])
  }
  box(x - 0.043, spire - 0.18, -0.63, x + 0.043, spire + 0.82, -0.54, 0x416266)
  box(x - 0.32, spire + 0.53, -0.65, x + 0.32, spire + 0.61, -0.52, 0x416266)
}

function west(f) {
  const front = forward(f, 0.54), loop = []
  rose(front, loop, 0.94, 4.92, 0.82, false)
  for (const x of [0.73, 1.57]) opening(front, loop, rect(x - 0.25, 7.2, x + 0.25, 8.93), 0.28, iron, 0)
  block(f, rect(0, -0.56, 2.46, 12.42), 0.54, 1.52, loop)
  for (const y of [7.04, 9.77, 12.06, 12.4]) front.box(0, y - 0.12, -1.53, 2.54, y + 0.027, 0.25, pale)
  for (let i = 0; i < 7; i++) {
    const x = 0.19 + 0.345 * i
    strip(front, circle(x, 9.41, 0.067, 8), circle(x, 9.41, 0.105, 8), 0.018, shade, true)
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.35 + 0.58 * i
    const arch = lancet(x, 9.84, 11.15, 0.23, 0.48)
    sheet(front, arch, [], 0.016, bone)
    strip(front, arch, lancet(x, 9.84, 11.15, 0.28, 0.56), 0.078, pale)
  }
}

function sanctuary(f, outline) {
  const { box } = f, holes = []
  rose(f, holes, 5.91, 9.82, 1.43, true)
  const hood = (a) => lancet(5.91, 7.96, 8.11, 2.25 + a, 4.5 + a)
  moulding(f, hood, [0, 0], [
    [0.075, 0.075, bone], [0.145, 0.075, stone], [0.18, 0.19, 0xb9aa96],
    [0.34, 0.19, pale], [0.34, 0, bone],
  ])
  for (const x of [5.18, 5.91, 6.64]) opening(f, holes, rect(x - 0.23, 15.54, x + 0.23, 16.19), 0.16, iron, 0)
  opening(f, holes, rect(7.87, 0.69, 8.29, 2.21), 0.18, iron, 9.375)
  sheet(f, outline, holes, 0, stone)
  for (const y of [6.9, 7.75, 7.88]) box(2.44, y, -0.04, 8.42, y + 0.083, 0.174, pale)
  box(2.46, 6.99, -0.01, 8.42, 7.75, 0.11, stone)
  lettering(f, 'DEUTSCHE EV. KIRCHE V.', 5.86, 7.4, 0.127, 4.46, 0.227, iron, 1, 0)
  lettering(f, 'YORKVILLE.', 5.86, 7.09, 0.127, 1.94, 0.21, iron, 1, 0)
  const crown = [[1.36, 11.72], [5.9, 18.42], [9.12, 13.63]]
  const bottom = [[1.36, 10.86], [5.9, 17.36], [9.12, 12.85]]
  strip(f, crown, bottom, 0.09, stone)
  for (let i = 0; i < 2; i++) {
    const p = crown[i], q = crown[i + 1]
    f.face([[...p, 0.09], [...q, 0.09], [...q, -0.18], [...p, -0.18]], pale)
    bar(f, p, q, 0.13, 0.116, pale)
  }
  strip(f, circle(5.9, 18.68, 0.12, 12), circle(5.9, 18.68, 0.29, 12), 0.09, bone, true)
  sheet(f, lancet(5.9, 16.32, 17.0, 0.23, 0.39), [], 0.106, shade)
  const porch = [], front = forward(f, 0.84), x = 5.82
  portal(front, porch, x, 3.42, 1.008, 1.69, true)
  const gable = [[3.62, 4.37], [x, 6.87], [8.02, 4.37]]
  block(f, [[4.15, -0.52], [4.15, 4.37], ...gable, [7.49, 4.37], [7.49, -0.52]], 0.84, 0.98, porch)
  for (let i = 0; i < 2; i++) {
    bar(front, gable[i], gable[i + 1], 0.22, 0.087, bone)
    bar(front, gable[i], gable[i + 1], 0.067, 0.095, shade)
  }
  for (const [u, h] of [[4.46, 4.43], [x, 5.91], [7.18, 4.43]])
    strip(front, circle(u, h, 0.116, 8), circle(u, h, 0.22, 8), 0.037, shade, true)
}

export function draw(batch, { ring, fit }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  const outline = nave(frame, ring, fit)
  sanctuary(frame, outline)
  belfry(frame, fit)
  west(frame)
}
