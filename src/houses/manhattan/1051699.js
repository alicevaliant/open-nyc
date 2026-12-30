import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const wall = 0xe2d2bf, stone = 0xc9b6a5, cream = 0xf2e5cf, shadow = 0x887366
const copper = 0xa66043, roof = 0x716963, iron = 0x373037, glass = 0x536076, red = 0x862331
const center = 11.848

function ringPoint([x, y], z) { return [x, y, z] }
function disk(x, y, r, n = 20) {
  return Array.from({ length: n }, (_, i) => {
    const a = 2 * Math.PI * i / n
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
}
function arch(x, r, sill, spring) {
  return [[x - r, sill], [x + r, sill], ...disk(x, spring, r, 40).slice(0, 21)]
}
function rect(x, r, b, h) {
  return [[x - r, b], [x + r, b], [x + r, h], [x - r, h]]
}
function panel({ face }, path, z, tint, holes = [], kind = 0) {
  const pts = path.slice(), starts = []
  for (const h of holes) {
    starts.push(pts.length)
    pts.push(...h)
  }
  const ids = earcut(pts.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i + 3).map(j => ringPoint(pts[j], z)), tint, kind)
  }
}
function rim({ face }, path, z, out, tint) {
  let p = path.at(-1)
  for (const q of path) {
    face([ringPoint(p, z), ringPoint(q, z), ringPoint(q, out), ringPoint(p, out)], tint)
    p = q
  }
}
function emboss(f, path, z, out, tint) {
  rim(f, path, z, out, shadow)
  panel(f, path, out, tint)
}

// Two unequal side slopes intersect the steep end hips. Close each down
// to the same datum so the short front gable can pass through the hip.
function shell(f, ring) {
  const { length: w, face, box } = f
  const [a, b] = ring
  const side = ring.map(([x, y]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], k = (TILE / 4096) ** 2 / w
    return [((x - a[0]) * dx + (y - a[1]) * dy) * k, ((x - a[0]) * dy - (y - a[1]) * dx) * k]
  })
  const back = [side[3], side[2]]
  function edge(i, d, h) {
    const [x, depth] = back[i]
    return [w * i + (x - w * i) * d / depth, h, -d]
  }
  const apex = [11.05, 28.08, -9.39], end = [11.05, 28.08, -22.88]
  const front = [edge(0, 4.46, 20.3), edge(1, 3.76, 19.19)]
  const rear = [edge(0, 28.07, 20.3), edge(1, 28.4, 19.06)]
  const floor = ([x, , z]) => [x, 18.9, z]
  const last = back.map(([x, d]) => [x, 20.36, -d])
  const mid = [edge(0, 27.96, 20.36), edge(1, 27.96, 20.36)]
  for (const i of [0, 1]) {
    const a = front[i], b = rear[i]
    face([a, b, end, apex], roof, 5, i ? 0.87 : 1.1)
    face([floor(a), floor(b), b, a], shadow)
    face([edge(i, 0, -0.85), edge(i, back[i][1], -0.85), floor(last[i]), edge(i, 0, 18.9)], stone)
    face([floor(mid[i]), mid[i], last[i], floor(last[i])], stone)
  }
  for (const [pair, top] of [[front, apex], [rear, end]]) {
    const [l, r] = pair
    face([l, top, r], roof, 5)
    face([l, r, floor(r), floor(l)], shadow)
  }
  face([mid[0], mid[1], last[1], last[0]], roof, 5)
  face([mid[0], mid[1], floor(mid[1]), floor(mid[0])], shadow)
  face([last[0], last[1], edge(1, back[1][1], -0.85), edge(0, back[0][1], -0.85)], stone)
  // Two short clusters above the ridge, not additional towers.
  for (const d of [9.93, 21.89]) box(10.72, 27.38, -d - 0.35, 11.38, 28.93, -d + 0.35, roof, 5)

  const top = [[0, 19.9], [5.2, 19.9], [center, 22.94], [w - 5.2, 19.9], [w, 19.9]]
  for (let i = 0; i < top.length - 1; i++) {
    const l = top[i], r = top[i + 1]
    face([[...l, 0], [...r, 0], [...r, -6.52], [...l, -6.52]], roof, 5)
    face([[...l, -6.52], [...r, -6.52], [r[0], 18.9, -6.52], [l[0], 18.9, -6.52]], shadow)
  }
  for (const x of [0, w]) face([[x, 18.9, 0], [x, 19.9, 0], [x, 19.9, -6.52], [x, 18.9, -6.52]], stone)
  return top
}

// Lathed stone shafts, or copper-clad bays against the street wall.
function turned({ face }, x, z, profile, tint, half = false) {
  const p = (i, [h, r]) => [x + r * Math.cos(i * Math.PI / 8), h, z + r * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < (half ? 8 : 16); i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j]
      face([p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], half && [3, 6, 7, 11, 14, 18].includes(j) ? 0x723d32 : tint, 0, 0.8 + 0.25 * Math.cos((i - 6) * Math.PI / 8))
    }
  }
}
function column(f, x, bottom, top, radius, out) {
  const { box } = f, r = radius
  const shape = [[0, 1.24], [0.16, 1.24], [0.26, 1.06], [0.4, 1.14], [0.53, 1], [0.65, 1]]
  turned(f, x, out, [...shape.map(([h, a]) => [bottom + h * r, a * r]),
    [top - 1.28 * r, 0.85 * r], [top - 1.16 * r, r], [top - 0.94 * r, r],
    [top - 0.85 * r, 0.92 * r], [top - 0.34 * r, 1.23 * r]], wall)
  box(x - 1.28 * r, top - 0.34 * r, out - 1.26 * r, x + 1.28 * r, top, out + 1.26 * r, cream)
  for (const dx of [-0.9 * r, 0.9 * r]) {
    const y = top - 0.59 * r
    emboss(f, disk(x + dx, y, 0.39 * r, 10), out + 0.61 * r, out + 1.27 * r, stone)
    panel(f, disk(x + dx, y, 0.19 * r, 8), out + 1.3 * r, cream)
  }
}

function cross({ box }, x, y, z, s) {
  box(x - s * 0.067, y, z, x + s * 0.067, y + s, z + s * 0.092, cream)
  box(x - s * 0.31, y + s * 0.61, z - 0.02, x + s * 0.31, y + s * 0.72, z + s * 0.067, cream)
}
function beam(f, a, b, thickness, z, out, color) {
  const [[x, y], [u, v]] = [a, b]
  const k = thickness / (2 * Math.hypot(x - u, y - v)), p = (y - v) * k, q = (u - x) * k
  emboss(f, [[x + p, y + q], [u + p, v + q], [u - p, v - q], [x - p, y - q]], z, out, color)
}
function windows(f, top) {
  const { length: w, box } = f, c = center
  const holes = []
  function recess(path, z, color, kind = 0) {
    holes.push(path)
    rim(f, path, z, 0, shadow)
    panel(f, path, z, color, [], kind)
  }
  for (const x of [3.38, w - 3.49]) {
    recess(rect(x, 0.76, 11.06, 14.6), -0.32, glass, 9.375)
    for (const dx of [-0.78, 0.78]) box(x + dx - 0.072, 11.01, -0.29, x + dx + 0.072, 14.8, 0.102, stone)
    for (const dx of [-0.45, 0.01, 0.45]) box(x + dx - 0.027, 11.06, -0.31, x + dx + 0.027, 14.61, -0.2, iron)
    for (let i = 1; i <= 5; i++) box(x - 0.76, 11.05 + i * 0.59, -0.3, x + 0.76, 11.1 + i * 0.59, -0.19, iron)
    box(x - 1.03, 10.89, -0.01, x + 1.03, 11.09, 0.2, cream)
    box(x - 1.1, 14.59, -0.02, x + 1.1, 15.28, 0.15, stone)
    box(x - 1.28, 15.24, -0.01, x + 1.28, 15.48, 0.35, cream)
    emboss(f, [[x - 1.2, 15.45], [x, 16.64], [x + 1.2, 15.45]], 0, 0.16, stone)
    for (const s of [-1, 1]) {
      beam(f, [x + s * 1.26, 15.44], [x, 16.71], 0.16, 0, 0.32, cream)
      beam(f, [x + s * 0.92, 15.52], [x, 16.42], 0.093, 0.14, 0.24, shadow)
    }
    for (const dx of [-0.53, 0, 0.53]) box(x + dx - 0.19, 9.98, 0, x + dx + 0.19, 10.87, 0.06, stone)
  }
  const opening = arch(c, 2.11, 9.67, 14.42), light = arch(c, 1.83, 9.78, 14.36)
  holes.push(opening)
  rim(f, opening, -0.25, 0, shadow)
  panel(f, opening, -0.25, stone, [light])
  rim(f, light, -0.54, -0.25, iron)
  panel(f, light, -0.54, glass, [], 9.375)
  const border = arch(c, 2.36, 9.57, 14.42)
  rim(f, border, 0, 0.13, stone)
  panel(f, border, 0.13, cream, [opening])
  rim(f, opening, 0, 0.13, shadow)
  emboss(f, [[c - 0.24, 16.29], [c + 0.24, 16.29], [c + 0.33, 16.99], [c - 0.33, 16.99]], -0.26, 0.23, stone)
  for (const dx of [-1, 1]) box(c + dx - 0.047, 9.78, -0.52, c + dx + 0.047, 14.36, -0.37, iron)
  for (let i = 1; i <= 5; i++) box(c - 1.83, 9.76 + i * 0.91, -0.49, c + 1.83, 9.82 + i * 0.91, -0.38, iron)
  for (const dx of [-1.41, 1.41]) {
    for (let i = 0; i < 4; i++) box(c + dx - 0.4, 10.26 + i * 0.91, -0.48, c + dx + 0.4, 10.36 + i * 0.91, -0.36, iron)
  }
  const arc = disk(c, 14.36, 1, 20)
  for (let i = 0; i < 10; i++) beam(f, arc[i], arc[i + 1], 0.07, -0.5, -0.4, iron)
  for (const i of [2, 8]) beam(f, arc[i], disk(c, 14.36, 1.84)[i], 0.07, -0.5, -0.4, iron)
  const eye = disk(c, 20.57, 0.48)
  recess(eye, -0.25, glass, 9.375)
  panel(f, disk(c, 20.57, 0.66), 0.12, stone, [eye])
  rim(f, eye, 0, 0.12, shadow)
  for (const x of [8.97, c, 14.73]) {
    recess(rect(x, 0.99, 2.15, 5.81), -0.35, red)
    for (const dx of [-0.51, 0.51]) {
      for (const y of [2.48, 3.47]) box(x + dx - 0.36, y, -0.351, x + dx + 0.36, y + 0.79, -0.302, 0x5c1f21)
      box(x + dx - 0.36, 4.45, -0.351, x + dx + 0.36, 5.51, -0.27, iron)
    }
    box(x - 0.04, 2.16, -0.35, x + 0.04, 5.8, -0.23, shadow)
  }
  panel(f, [[0, -0.85], [w, -0.85], ...top.slice().reverse()], 0, wall, holes)
}

function upper(f) {
  const { box, length: w } = f, c = center
  for (const [y, h, z, tint] of [[7.85, 8.14, 0.27, stone], [9.59, 9.75, 0.18, cream],
    [17.41, 17.64, 0.22, stone], [18.12, 18.65, 0.24, cream], [18.68, 18.88, 0.35, stone],
    [19.35, 19.55, 0.56, stone], [19.55, 19.9, 0.74, cream]]) {
    box(0, y, -0.02, w, h, z, tint)
  }
  for (let i = 0; i < 47; i++) {
    const x = (i + 0.5) * w / 47
    box(x - 0.11, 19.04, 0, x + 0.11, 19.37, 0.48, wall)
  }
  for (const side of [-1, 1]) {
    const x = c + side * 4.66
    for (const [b, h, d, tint] of [[7.66, 8.22, 0.78, stone], [8.21, 9.51, 0.62, wall],
      [9.51, 9.77, 0.92, cream], [17.4, 18.34, 0.87, wall], [18.34, 18.52, 1, cream],
      [18.51, 19.71, 0.92, stone], [19.69, 19.92, 1.13, cream]]) box(x - 1.18, b, -0.01, x + 1.18, h, d, tint)
    for (const dx of [-0.584, 0.584]) column(f, x + dx, 9.77, 17.4, 0.45, 0.52)
    for (let i = 0; i < 8; i++) emboss(f, disk(x, 14.09 + i * 0.37, 0.115, 8), 0, 0.26, stone)
    const edge = c + side * 11.45
    for (let i = 0; i < 15; i++) box(edge - 0.38, 9.76 + i * 0.5, 0, edge + 0.38, 10.23 + i * 0.5, 0.066, wall)
    const wing = c + side * 8.72
    box(wing - 3, 19.87, -1.23, wing + 3, 20.26, -0.15, stone)
    box(wing - 3, 21.4, -1.03, wing + 3, 21.64, -0.33, cream)
    for (const dx of [-2.08, 2.08]) {
      box(wing + dx - 0.88, 20.2, -1.04, wing + dx + 0.88, 21.95, -0.23, wall)
      emboss(f, disk(wing + dx, 21.02, 0.61, 14), -0.24, -0.15, stone)
      emboss(f, disk(wing + dx, 21.09, 0.37, 12), -0.15, -0.06, cream)
    }
    for (let i = -3; i <= 3; i++) box(wing + i * 0.34 - 0.083, 20.25, -0.77, wing + i * 0.34 + 0.083, 21.43, -0.45, wall)
    beam(f, [c + side * 6.24, 19.9], [c, 22.8], 0.43, -0.14, 1.04, stone)
    beam(f, [c + side * 6.32, 20.03], [c, 22.98], 0.17, -0.15, 1.19, cream)
    for (let j = 0; j < 12; j++) {
      const x = c + side * (j + 0.5) * 0.48, y = 22.55 - Math.abs(x - c) * 0.46
      box(x - 0.087, y - 0.22, 0, x + 0.087, y, 0.76, wall)
    }
    for (let i = 0; i < 4; i++) {
      const base = c + side * (0.62 + 0.2 * i)
      beam(f, [base, 19.81], [base + side * 0.55, 20.68 - 0.23 * i], 0.143, 0, 0.29, cream)
    }
  }
  box(c - 0.4, 22.89, -0.2, c + 0.4, 23.35, 0.93, stone)
  cross(f, c, 23.3, 0.69, 2.07)
}

function porch(f) {
  const { box } = f, c = center
  for (const s of [-1, 1]) {
    const x = c + s * 8.5
    for (let i = 0; i < 13; i++) box(x - 3.32, 0.12 + 0.59 * i, -0.003, x + 3.32, 0.66 + 0.59 * i, 0.092, stone)
    // Rounded bays carried over the red side doors.
    box(x - 1.56, -0.45, 0.04, x + 1.56, 2.9, 0.47, stone)
    box(x - 0.97, 0.03, 0.45, x + 0.97, 2.52, 0.53, red)
    box(x - 0.02, 0.04, 0.51, x + 0.02, 2.49, 0.57, iron)
    for (const dx of [-0.49, 0.49]) box(x + dx - 0.34, 1.63, 0.52, x + dx + 0.34, 2.27, 0.55, iron)
    turned(f, x, 0.11, [[2.74, 0.39], [2.78, 1.38], [2.96, 1.52], [3.1, 1.4], [3.34, 1.35],
      [4.28, 1.35], [4.35, 1.46], [4.46, 1.46], [4.52, 1.35], [6.67, 1.35], [6.82, 1.46],
      [7.04, 1.43], [7.22, 1.63], [7.38, 1.63], [7.51, 1.39], [7.73, 1.18], [7.88, 0.69],
      [8.04, 0.55], [8.14, 0.62], [8.2, 0.02]], copper, true)
    for (let j = 0; j < 10; j++) {
      const a = c + s * (3.16 + 0.282 * j), b = a + s * 0.282, y = (10 - j) * 0.195
      box(Math.min(a, b), -0.36, 0.01, Math.max(a, b), y, 2.86, stone)
      for (const z of [1.59, 2.79]) box(a - 0.025, y - 0.04, z, a + 0.025, y + 1.17, z + 0.05, iron)
    }
    for (const z of [1.59, 2.79]) beam(f, [c + s * 3.16, 3.06], [c + s * 5.87, 1.17], 0.076, z, z + 0.07, iron)
    const pier = c + s * 4.22
    box(pier - 0.47, -0.45, 0, pier + 0.47, 2.15, 1.5, stone)
    for (const r of [1.4, 4.22]) column(f, c + s * r, 2.15, 6.86, 0.339, 1.02)
  }
  box(c - 3.16, -0.6, -0.02, c + 3.16, 2.15, 2.86, wall)
  for (const dx of [-1.7, 1.7]) {
    box(c + dx - 0.43, 0.31, 2.84, c + dx + 0.43, 1.47, 2.88, iron)
    for (const y of [0.59, 0.88, 1.17]) box(c + dx - 0.42, y, 2.874, c + dx + 0.42, y + 0.03, 2.91, shadow)
  }
  for (let j = -16; j <= 16; j++) {
    const x = c + j * 0.195
    box(x - 0.019, 2.15, 2.79, x + 0.019, 3.08, 2.84, iron)
  }
  box(c - 3.2, 3.03, 2.77, c + 3.2, 3.11, 2.86, iron)
  box(c - 4.76, 6.85, -0.015, c + 4.76, 7.76, 1.63, stone)
  box(c - 4.97, 7.74, -0.03, c + 4.97, 8.12, 1.79, cream)
  emboss(f, disk(c, 8.13, 1.58, 32).slice(0, 17), 0, 1.76, wall)
  panel(f, disk(c, 8.13, 1.32, 32).slice(0, 17), 1.79, shadow)
  for (let i = 1; i < 12; i++) beam(f, [c, 8.15], disk(c, 8.13, 1.15, 24)[i], 0.1, 1.78, 1.88, stone)
  emboss(f, disk(c, 8.58, 0.41, 14), 1.87, 1.92, cream)
  box(c - 0.29, 9.61, 0.45, c + 0.29, 10.12, 1.33, stone)
  cross(f, c, 10.09, 1.09, 1.17)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const top = shell(f, ring)
  windows(f, top)
  upper(f)
  porch(f)
}
