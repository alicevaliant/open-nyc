import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Central nave only. x from east end of the short 90th Street edge; +z toward street.
const stone = 0xc6bdad, pale = 0xe2d9c8, joint = 0x998f80, rubble = 0xa69e90
const shadow = 0x605d59, iron = 0x383637, slate = 0x64625f
const axis = 6.12

function shell({ face }, { ring, fit }) {
  const [[x, z], [x1, z1]] = ring, dx = x1 - x, dz = z1 - z
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  const local = ring.map(([u, v]) => [((u - x) * dx + (v - z) * dz) * scale,
    ((v - z) * dx - (u - x) * dz) * scale])
  const [a, b, c, d, e, g] = local
  const rear = [axis, d[1] + (e[1] - d[1]) * (axis - d[0]) / (e[0] - d[0])]
  const top = ([x, z]) => [x, fit.ridge - fit.slope * Math.abs(x - axis), z]
  const foot = ([x, z]) => [x, -1.32, z]
  const path = [b, c, d, rear, e, g, a]
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i]
    face([foot(p), foot(q), top(q), top(p)], rubble, 0, 0.79)
    face([top(p), top(q), top([axis, 0])], slate, 0, i < 4 ? 0.92 : 1)
  }
}

// Two curved shoulders meeting at a point; used for openings and nested stone profiles.
function curve(x, y, w, h, z, t) {
  return [x + w * t * (2 - Math.abs(t)), y + h * (1 - Math.abs(t)) ** 0.81, z]
}
function arch({ face }, x, y, w, h, z, thickness, color, n = 5) {
  const at = (i, r) => curve(x, y, w + r, h + r, z, i / n)
  for (let i = -n; i < n; i++)
    face([at(i, 0), at(i + 1, 0), at(i + 1, thickness), at(i, thickness)], color)
}
function opening(f, x, bottom, spring, top, w, ceiling, z, depth, glass) {
  const { face, box } = f, back = z - depth, left = x - w, right = x + w
  const at = (i, z) => curve(x, spring, w, top - spring, z, i / 10)
  const backing = glass ? 0x96acb8 : 0x222329
  function reveal(a, b) {
    face([a, b, [b[0], b[1], back], [a[0], a[1], back]], shadow)
  }
  reveal([left, bottom, z], [left, spring, z])
  reveal([right, spring, z], [right, bottom, z])
  face([[left, bottom, back], [right, bottom, back], [right, spring, back], [left, spring, back]], backing, glass ? 9.375 : 0)
  for (let i = -10; i < 10; i++) {
    const a = at(i, z), b = at(i + 1, z)
    reveal(a, b)
    face([a, b, [b[0], ceiling, z], [a[0], ceiling, z]], glass ? rubble : stone)
    face([at(i, back), at(i + 1, back), [x, spring, back]], backing, glass ? 9.375 : 0)
  }
  for (const [add, t, depth, color] of [[0, 0.09, 0.07, joint], [0.09, 0.075, 0.1, pale], [0.165, 0.045, 0.06, shadow]]) {
    arch(f, x, spring, w + add, top - spring + add, z + depth, t, color, 10)
    for (const a of [left - add - t, right + add]) box(a, bottom, z - 0.03, a + t, spring, z + depth, color)
  }
}
function circle({ face }, x, y, radius, z, border, center) {
  const p = (i, r) => [x + r * Math.cos(i * Math.PI / 9), y + r * Math.sin(i * Math.PI / 9), z]
  for (let i = 0; i < 18; i++) {
    face([p(i, radius), p(i + 1, radius), p(i + 1, radius * 0.8), p(i, radius * 0.8)], border)
    face([p(i, radius * 0.8), p(i + 1, radius * 0.8), [x, y, z]], center)
  }
}
function peak({ face }, x, base, apex, w, z, t, color) {
  for (const s of [-1, 1]) face([[x, apex, z], [x + s * w, base, z],
    [x + s * w, base + t, z], [x, apex + t, z]], color)
}
function parapet(f) {
  const { box, length: w } = f
  for (const [l, r, h] of [[0, 2.32, 22.72], [2.32, 4.49, 24.02], [4.49, 7.75, 25.62], [7.75, 9.8, 24.02], [9.8, w, 22.72]]) {
    box(l, 19.3, -1.32, r, h - 0.31, 0, rubble)
    box(l, h - 0.31, -1.35, r, h - 0.16, 0.12, joint)
    box(l - 0.07, h - 0.16, -1.4, r + 0.07, h, 0.23, pale)
    const n = h > 25 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const x = l + (i + 0.5) * (r - l) / n
      arch(f, x, h - 1.17, 0.36, 0.55, 0.081, 0.087, shadow)
      for (const dx of [-0.445, 0.36]) box(x + dx, h - 1.81, 0, x + dx + 0.085, h - 1.17, 0.089, joint)
    }
  }
  box(axis - 0.22, 25.62, -0.76, axis + 0.22, 27.8, -0.32, joint)
  box(axis - 0.8, 26.73, -0.745, axis + 0.8, 27.13, -0.312, stone)
  peak(f, axis, 18.21, 23.4, w / 2, 0.146, 0.36, shadow)
  peak(f, axis, 18.42, 23.61, w / 2, 0.17, 0.22, pale)
}

function greatWindow(f) {
  const { box, face, length: w } = f, center = 6.26, bay = 1.26
  const l = center - 2.5 * bay, r = center + 2.5 * bay
  for (const [a, b] of [[0, l], [r, w]]) {
    face([[a, 10.35, 0], [b, 10.35, 0], [b, 19.3, 0], [a, 19.3, 0]], rubble)
    for (let i = 0; i < 32; i++) {
      const y = 10.35 + i * 0.28
      box(a, y, -0.013, b, y + 0.043, 0.04, joint)
      for (let x = a + (i % 2 ? 0.55 : 1.09); x < b - 0.1; x += 1.04)
        box(x, y + 0.02, -0.008, x + 0.035, y + 0.28, 0.037, joint)
    }
  }
  opening(f, center, 10.35, 15.1, 18.51, bay * 2.5, 19.3, 0, 0.49, true)
  for (let i = 1; i < 5; i++) {
    const x = l + i * bay
    box(x - 0.091, 10.35, -0.5, x + 0.091, 15.13, -0.095, shadow)
    box(x - 0.056, 10.35, -0.094, x + 0.056, 15.13, -0.012, pale)
  }
  for (let i = -2; i <= 2; i++) {
    const x = center + i * bay
    for (const y of [11.02, 11.98, 12.93]) box(x - 0.63, y, -0.491, x + 0.63, y + 0.039, -0.393, shadow)
    arch(f, x, 13.22, 0.53, 1.26, -0.325, 0.11, shadow)
    for (const side of [-1, 1]) {
      const t = x + side * 0.277
      box(t - 0.027, 14.28, -0.47, t + 0.027, 14.79, -0.23, joint)
      arch(f, t, 14.78, 0.23, 0.295, -0.197, 0.058, shadow)
    }
    const rise = [2.56, 1.99, 0.98][Math.abs(i)]
    arch(f, x, 15.16, 0.53, rise, -0.128, 0.09, shadow)
    arch(f, x, 15.16, 0.43, rise - 0.12, -0.116, 0.096, pale)
    if (Math.abs(i) < 2) circle(f, x, 15.78 + rise * 0.22, 0.28, -0.095, shadow, 0x8e9ea2)
  }
  box(l, 15.07, -0.48, r, 15.2, -0.045, joint)
  // High roundel within a steep pointed hood.
  peak(f, center, 17.03, 21.92, 2.52, 0.16, 0.13, shadow)
  peak(f, center, 17.16, 22.05, 2.52, 0.18, 0.16, pale)
  circle(f, center, 19.65, 0.78, 0.21, shadow, stone)
  circle(f, center, 19.65, 0.62, 0.22, pale, 0xaaa9a0)
}

function porch(f) {
  const { box, face } = f, z = 0.56, bay = 2.07
  for (let i = -1; i <= 1; i++) {
    const x = axis + i * bay
    opening(f, x, 0, 2.02, 2.75, 0.82, 3.35, z, 0.43, false)
    for (let k = -3; k <= 3; k++) box(x + k * 0.21 - 0.015, 0, z - 0.14, x + k * 0.21 + 0.015, 1.96, z - 0.08, iron)
    box(x - 0.82, 1.61, z - 0.17, x + 0.82, 1.67, z - 0.04, iron)
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const x = axis + i * bay
    box(x - 0.215, 0, 0, x + 0.215, 3.35, z, stone)
    box(x - 0.265, 0, z - 0.21, x + 0.265, 0.34, z + 0.21, joint)
    circle(f, x, 2.97, 0.181, z + 0.045, pale, shadow)
  }
  const a = axis - 3.32, b = axis + 3.32
  box(a, 3.35, 0, b, 8.15, z, stone)
  box(a, 3.54, z, b, 4.33, z + 0.032, joint)
  for (let i = 0; i < 10; i++) {
    const x = a + 0.35 + i * 0.66
    box(x - 0.294, 3.6, z, x + 0.294, 4.25, z + 0.072, pale)
    circle(f, x, 3.92, 0.244, z + 0.093, joint, stone)
  }
  for (const y of [3.35, 4.36, 7.37]) box(a - 0.04, y, z - 0.12, b + 0.04, y + 0.145, z + 0.19, pale)
  for (const dx of [-1.98, 1.98]) {
    const x = axis + dx
    box(x - 0.99, 4.87, z, x + 0.99, 7.23, z + 0.04, shadow)
    for (const i of [-1, 0, 1]) {
      const t = x + i * 0.61
      box(t - 0.23, 5, z + 0.033, t + 0.23, 6.9, z + 0.084, 0x35414b, 9.375)
      arch(f, t, 6.57, 0.225, 0.37, z + 0.134, 0.076, pale)
      for (const side of [-1, 1]) box(t + side * 0.263 - 0.037, 5, z, t + side * 0.263 + 0.037, 6.59, z + 0.13, stone)
    }
    box(x - 1, 6.22, z + 0.04, x + 1, 6.3, z + 0.15, joint)
  }
  for (let i = 0; i < 5; i++) box(axis - 0.72, 5.01 + i * 0.29, z, axis + 0.72, 5.076 + i * 0.29, z + 0.035, joint)
  face([[a, 8.15, z], [b, 8.15, z], [axis, 10.91, z]], stone)
  for (const x of [a, b]) face([[x, 8.15, z], [axis, 10.91, z], [axis, 10.91, 0], [x, 8.15, 0]], slate)
  peak(f, axis, 7.93, 10.69, 3.32, z + 0.025, 0.16, joint)
  peak(f, axis, 8.09, 10.85, 3.32, z + 0.051, 0.12, pale)
  circle(f, axis, 9.02, 0.5, z + 0.072, joint, pale)
  box(axis - 0.078, 10.91, z - 0.22, axis + 0.078, 11.54, z + 0.03, joint)
  box(axis - 0.22, 11.18, z - 0.2, axis + 0.22, 11.31, z + 0.05, joint)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { length: w, box } = f
  shell(f, spec)
  box(0, -1.32, -0.22, w, 10.35, 0, stone)
  for (let i = 0; i < 20; i++) box(0, i * 0.48, -0.005, w, i * 0.48 + 0.041, 0.048, joint)
  box(0, 9.64, -0.04, w, 9.89, 0.28, joint)
  box(0, 10.11, -0.04, w, 10.35, 0.34, pale)
  for (let i = 0; i < 24; i++) {
    const x = (i + 0.5) * w / 24
    box(x - 0.128, 9.89, 0, x + 0.128, 10.11, 0.296, shadow)
  }
  parapet(f)
  greatWindow(f)
  porch(f)
}
