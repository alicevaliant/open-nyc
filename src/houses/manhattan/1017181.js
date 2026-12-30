import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const marble = 0xe1d9cc, cream = 0xf1e9dc, bed = 0xc6bcae, joint = 0xaa9d90
const inner = 0x90806e, iron = 0x344443, bronze = 0x282620

function panel({ face }, l, low, r, high, z, color) {
  face([[l, low, z], [r, low, z], [r, high, z], [l, high, z]], color)
}

// Divide the exact outline across the narrow connector. The western seam
// copy on 4824/6157 remains a separate map extrusion.
function envelope(f, ring, roof) {
  const [a, b] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const p = ring.map(([x, z]) => {
    x = (x - a[0]) * TILE / 4096
    z = (z - a[1]) * TILE / 4096
    return [x * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - x * Math.sin(angle)]
  })
  const rear = ([x]) => [x, p[8][1] + (x - p[8][0]) * (p[9][1] - p[8][1]) / (p[9][0] - p[8][0])]
  const u = rear(p[21]), v = rear(p[16])
  function block(plan, h, front = false) {
    const cap = earcut(plan.flat())
    for (let i = 0; i < cap.length; i += 3)
      f.face(cap.slice(i, i + 3).reverse().map(j => [plan[j][0], h, plan[j][1]]), 0x9a9286, 5)
    for (let i = front ? 1 : 0; i < plan.length; i++) {
      if (h === 8.37 && (i === 1 || i === plan.length - 1)) continue
      const [x, z] = plan[i], [r, d] = plan[(i + 1) % plan.length]
      f.face([[x, -1, z], [r, -1, d], [r, h, d], [x, h, z]], bed)
    }
  }
  block([...p.slice(0, 9), u, p[21]], roof, true)
  block([u, v, ...p.slice(16)], 8.37)
  block([v, ...p.slice(9, 17)], 12)
}

function circle(f, x, y, z, r, color, count = 20) {
  const p = a => [x + r * Math.cos(a), y + r * Math.sin(a), z]
  for (let j = 0; j < count; j++)
    f.face([[x, y, z], p(2 * Math.PI * j / count), p(2 * Math.PI * (j + 1) / count)], color)
}

function shaft(f, x, z, low, high, a, b, color, n = 16) {
  const p = (i, r, y) => [x + r * Math.cos(2 * Math.PI * i / n), y, z + r * Math.sin(2 * Math.PI * i / n)]
  for (let i = 0; i < n; i++)
    f.face([p(i + 1, a, low), p(i, a, low), p(i, b, high), p(i + 1, b, high)], color, 0,
      0.88 + 0.15 * Math.sin(2 * Math.PI * (i + 1) / n))
}

function grille(f, x) {
  const { box } = f
  box(x - 0.78, 2.06, 0, x + 0.78, 5.29, 0.06, cream)
  panel(f, x - 0.54, 2.29, x + 0.54, 5.04, 0.07, bronze)
  panel(f, x - 0.47, 2.36, x + 0.47, 4.94, 0.08, 0x475454)
  for (let j = -3; j <= 3; j++) box(x + j * 0.15 - 0.018, 2.32, 0.08, x + j * 0.15 + 0.018, 5, 0.15, iron)
  for (const y of [2.4, 2.57, 3.56, 3.68, 4.74, 4.92]) box(x - 0.5, y, 0.12, x + 0.5, y + 0.048, 0.17, iron)
}

function loggia(f, { axis: x, landing: floor, columnOffset: dx }) {
  const { box, face } = f
  const l = x - 4.84, r = x + 4.84, spring = 7.7
  // A barrel vault between two lower, square-headed soffits.
  panel(f, l, floor, r, 9.9, -3.86, inner)
  box(l, floor - 0.15, -3.86, r, floor, 0.23, bed)
  for (const t of [l, r]) face([[t, floor, 0], [t, floor, -3.86], [t, spring, -3.86], [t, spring, 0]], bed)
  for (const [a, b] of [[l, x - 2], [x + 2, r]]) {
    box(a, 6.8, -3.86, b, spring, 0, marble)
    box(a, 6.78, -3.86, b, 6.94, 0.19, cream)
    box(a, 7.14, 0, b, 7.28, 0.26, bed)
  }
  const arc = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 32), spring + radius * Math.sin(i * Math.PI / 32), z]
  for (let i = 0; i < 32; i++) {
    const a = arc(i, 2, 0), b = arc(i + 1, 2, 0)
    face([b, a, [a[0], 9.93, 0], [b[0], 9.93, 0]], marble)
    face([a, b, arc(i + 1, 2, -3.86), arc(i, 2, -3.86)], inner, 0, 0.74)
    for (const [lo, hi, d, tint] of [[2, 2.12, 0.09, cream], [2.12, 2.25, 0.07, joint], [2.25, 2.36, 0.12, cream]])
      face([arc(i, lo, d), arc(i, hi, d), arc(i + 1, hi, d), arc(i + 1, lo, d)], tint)
    circle(f, ...arc(i + 0.5, 2.18, 0.09), 0.048, cream, 7)
  }
  for (const s of [-1, 1]) {
    const c = x + s * dx, t = x + 3.68 * s
    panel(f, s < 0 ? l : x + 2, spring, s < 0 ? x - 2 : r, 9.93, 0, marble)
    for (const [radius, tint, depth] of [[0.78, joint, 0.03], [0.72, cream, 0.065], [0.56, bed, 0.08], [0.39, marble, 0.11]])
      circle(f, t, 8.89, depth, radius, tint)
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI * i / 8
      circle(f, t + 0.48 * Math.cos(angle), 8.89 + 0.48 * Math.sin(angle), 0.12, 0.065, cream, 6)
    }
    circle(f, t, 8.89, 0.134, 0.19, joint, 12)
    box(c - 0.51, floor, -0.63, c + 0.51, 1.65, 0.39, cream)
    for (const [y, h, a, b] of [[1.65, 1.81, 0.51, 0.4], [1.81, 6.55, 0.4, 0.326], [6.55, 6.73, 0.326, 0.53]])
      shaft(f, c, -0.12, y, h, a, b, cream)
    box(c - 0.56, 6.73, -0.69, c + 0.56, 6.8, 0.45, marble)
    for (const j of [-0.39, 0.39]) {
      circle(f, c + j, 6.66, 0.44, 0.16, joint)
      circle(f, c + j, 6.66, 0.45, 0.125, cream)
      circle(f, c + j, 6.66, 0.46, 0.065, bed)
    }
    box(t - 0.98, 2.13, -0.39, t + 0.98, 2.23, 0.13, cream)
    for (let j = -3; j <= 3; j++) {
      shaft(f, t + j * 0.26, -0.1, floor, 1.79, 0.075, 0.109, marble, 8)
      shaft(f, t + j * 0.26, -0.1, 1.79, 2.13, 0.109, 0.051, marble, 8)
    }
  }
  box(x - 1.46, floor, -3.83, x + 1.46, 5.77, -3.57, bed)
  box(x - 1.56, 5.72, -3.85, x + 1.56, 5.95, -3.42, marble)
  panel(f, x - 1, floor, x + 1, 5.15, -3.55, bronze)
  for (const j of [-0.47, 0.47]) for (const y of [1.57, 2.56, 3.55])
    box(x + j - 0.33, y, -3.55, x + j + 0.33, y + 0.79, -3.48, iron)
  for (let j = -5; j <= 5; j++) panel(f, x + j * 0.169, 4.53, x + j * 0.169 + 0.04, 5, -3.47, inner)
  box(x - 0.027, 5.9, -1.66, x + 0.047, 9.73, -1.6, bronze)
  shaft(f, x, -1.63, 5.72, 6.17, 0.43, 0.02, bronze, 8)
  shaft(f, x, -1.63, 4.78, 5.72, 0.23, 0.35, 0x564737, 8)
  shaft(f, x, -1.63, 4.56, 4.78, 0.02, 0.26, bronze, 8)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, length } = f
  const { axis: x, roof, landing, attic, windowOffset } = fit
  envelope(f, ring, roof)
  for (const [l, r] of [[0, x - 4.84], [x + 4.84, length]]) {
    panel(f, l, -1, r, 9.93, 0, marble)
    box(l, -0.65, -0.04, r, 1.29, 0.12, bed)
    box(l, 1.25, -0.05, r, 1.41, 0.2, cream)
    for (let i = 0; i < 18; i++) panel(f, l, 1.52 + i * 0.46, r, 1.54 + i * 0.46, 0.021, bed)
    for (const [y, h, d, tint] of [[6.76, 6.93, 0.12, cream], [6.93, 7.06, 0.07, joint],
      [7.06, 7.27, 0.16, bed], [7.27, 7.44, 0.32, cream], [7.44, 7.56, 0.13, bed]])
      box(l, y, -0.02, r, h, d, tint)
  }
  for (const s of [-1, 1]) {
    grille(f, x + windowOffset * s)
    const center = x + 10.38 * s
    for (const d of [-1.65, 1.65]) box(center + d - 0.26, 1.42, -0.02, center + d + 0.26, 6.77, 0.12, cream)
    panel(f, center - 1.19, 7.99, center + 1.19, 9.4, 0.035, joint)
    panel(f, center - 1.14, 8.04, center + 1.14, 9.35, 0.05, marble)
  }
  panel(f, 0, 9.93, length, roof, 0, marble)
  for (const [y, h, d, tint] of [[9.86, 10.03, 0.21, cream], [10.03, 10.5, 0.24, joint],
    [10.5, 10.63, 0.63, bed], [10.63, 10.8, 0.9, cream], [10.8, 10.92, 0.77, joint]])
    box(0, y, -0.05, length, h, d, tint)
  for (let t = 0.21; t < length - 0.12; t += 0.35)
    box(t, 10.21, 0.19, t + 0.17, 10.5, 0.55, marble)
  box(0, roof, -0.41, length, 11.97, 0.25, marble)
  box(0, 11.95, -0.44, length, 12.12, 0.33, cream)
  box(x - 3.31, 11.63, -0.28, x + 3.31, attic, 0.36, marble)
  box(x - 3.38, attic - 0.17, -0.38, x + 3.38, attic, 0.44, cream)
  for (const s of [-1, 1]) {
    const t = x + s * 2.04
    circle(f, t, 12.06, 0.39, 0.44, bed)
    circle(f, t, 12.1, 0.41, 0.36, cream)
  }
  loggia(f, fit)
  box(x - 4.84, -1, -0.08, x + 4.84, landing, 0.12, bed)
  for (let i = 0; i < 9; i++) {
    const y = landing * (9 - i) / 9, z = 0.15 + 0.39 * i
    box(x - 1.84, -0.35, z, x + 1.84, y, z + 0.39, bed)
    box(x - 1.85, y - 0.062, z + 0.33, x + 1.85, y + 0.009, z + 0.41, cream)
  }
}
