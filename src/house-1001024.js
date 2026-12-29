import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

const stone = 0xd2c8b8, light = 0xe2d8c7, shade = 0x948679, joint = 0x756e67
const sash = 0x312e2c, glass = 0x425568
const grade = -0.68

// Keep map-style treatment below the photograph and on the unobserved returns.
// The upper map parts start at y=91; close beneath them, not over them.
function shell(batch, spec) {
  const plan = spec.ring.map(p => p.map(v => v * TILE / 4096))
  const roof = plan.map(([x, z]) => batch.vertex(x, 91, z, 0xaca594, 1, 5))
  batch.quad(...roof)
  for (const [i, [x, z]] of plan.entries()) {
    const [u, v] = plan[(i + 1) % plan.length]
    const h = i === 0 ? 8.12 + grade : 91
    const { code, left, bays } = wallPlan(Math.hypot(u - x, v - z), 92, 1, [14, 0, 0, 9][i], 23, 1896)
    batch.quad(batch.vertex(x, -2, z, stone, 0.71, code, left + bays),
      batch.vertex(u, -2, v, stone, 0.71, code, left),
      batch.vertex(u, h, v, stone, 0.93, code, left),
      batch.vertex(x, h, z, stone, 0.93, code, left + bays))
  }
}

function panel({ face }, a, y, b, h, z, color, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

// Recess with stone jambs, deep head shadow, sash and sloping sill.
function lightWell(f, x, y, width, height, decorated = false) {
  const a = x - width / 2, b = x + width / 2, h = y + height
  panel(f, a, y, b, h, -0.29, sash)
  panel(f, a + 0.07, y + 0.09, b - 0.07, h - 0.1, -0.27, glass, 9.375)
  panel(f, a, h - height * 0.25, b, h - height * 0.25 + 0.065, -0.24, sash)
  for (const t of [a, b]) f.face([[t, y, 0], [t, h, 0], [t, h, -0.29], [t, y, -0.29]], shade)
  f.face([[a, h, 0], [a, h, -0.29], [b, h, -0.29], [b, h, 0]], joint)
  f.face([[a, y, -0.29], [a, y - 0.06, 0.17], [b, y - 0.06, 0.17], [b, y, -0.29]], light)
  panel(f, a - 0.09, y - 0.17, b + 0.09, y - 0.055, 0.17, shade)
  if (decorated) {
    for (const l of [a - 0.14, b]) f.box(l, y, 0, l + 0.14, h + 0.1, 0.14, light)
    f.box(a - 0.19, h, 0, b + 0.19, h + 0.12, 0.2, stone)
    f.box(a - 0.24, h + 0.12, 0, b + 0.24, h + 0.24, 0.26, light)
  }
}

function office(f) {
  const step = f.length / 11
  // Blocks run continuously between openings. Cut the joints at the piers.
  const rows = [17.59, 22.46, 27.36, 32.36, 37.36, 42.27, 47.18, 52.18, 57, 61.73, 66.55]
  for (const [i, y] of rows.entries()) {
    const low = i ? (y + rows[i - 1]) / 2 : 15.62
    const high = i === 10 ? 68.95 : (y + rows[i + 1]) / 2
    const bottom = y - (i ? 1.49 : 1.31), top = y + (i ? 1.49 : 1.31)
    panel(f, 0, low, f.length, bottom, 0, stone)
    panel(f, 0, top, f.length, high, 0, stone)
    for (let j = 0; j < 11; j++) {
      const x = (j + 0.5) * step
      lightWell(f, x, bottom, 1.74, top - bottom)
      for (const [l, r] of [[x - 1.06, x - 0.87], [x + 0.87, x + 1.06]])
        panel(f, l, bottom, r, top, 0, light)
    }
    for (let j = 0; j <= 11; j++) {
      const l = j === 0 ? 0 : (j - 0.5) * step + 0.87
      const r = j === 11 ? f.length : (j + 0.5) * step - 0.87
      panel(f, l, bottom, r, top, -0.05, joint)
      for (let k = 0; k < 6; k++) {
        const b = low + (high - low) * k / 6, t = low + (high - low) * (k + 1) / 6 - 0.108
        panel(f, l, b, r, t, 0.077, k % 2 ? stone : 0xd8cfc0)
        panel(f, l, t, r, t + 0.108, 0.018, 0x635a53)
        f.face([[l, b, -0.05], [r, b, -0.05], [r, b, 0.077], [l, b, 0.077]], shade)
      }
    }
    if (i === 0 || i === 2 || i === 6 || i === 8) {
      f.box(-0.04, high - 0.18, 0, f.length + 0.04, high, 0.23, shade)
      f.box(-0.07, high, 0, f.length + 0.07, high + 0.15, 0.29, light)
    }
  }
}

// Shallow silhouettes and a few facets stand for the pale projecting drapery.
function relief(f, x, y, s) {
  const ring = (width, h, offset, depth) => [-1, -0.41, 0.42, 1].map(t => [
    x + (offset + width * t) * s, y + h * s, 0.18 + (depth - Math.abs(t) * 0.21) * s,
  ])
  const profile = [ring(0.41, 0.17, 0, 0.57), ring(0.34, 1.88, 0.04, 0.55),
    ring(0.43, 2.44, 0, 0.64), ring(0.37, 2.71, 0, 0.57), ring(0.15, 2.79, -0.05, 0.46),
    ring(0.23, 3.04, -0.08, 0.57), ring(0.18, 3.24, -0.05, 0.52), ring(0.07, 3.31, 0, 0.44)]
  for (let i = 1; i < profile.length; i++) {
    const p = profile[i - 1], q = profile[i]
    for (let j = 0; j < 3; j++) f.face([p[j], p[j + 1], q[j + 1], q[j]], [shade, light, stone][j])
  }
  f.box(x - 0.51 * s, y, 0, x + 0.51 * s, y + 0.22 * s, 0.71 * s, light)
  for (const t of [-0.25, -0.02, 0.2])
    f.face([[x + t * s, y + 0.22 * s, 0.72 * s], [x + (t + 0.09) * s, y + 0.22 * s, 0.72 * s],
      [x + (0.12 + t * 0.5) * s, y + 2.1 * s, 0.72 * s]], shade)
}

function lower(f) {
  const w = f.length, step = w / 11
  for (const [y, h, depth, tint] of [[8.12, 9.33, 0.33, stone], [9.33, 10.16, 0.39, shade],
    [10.16, 10.5, 0.64, light], [14.52, 14.95, 0.15, stone], [14.95, 15.22, 0.32, shade], [15.22, 15.62, 0.55, light]])
    f.box(0, y, -0.35, w, h, depth, tint)
  for (let i = 0; i < 11; i++) {
    const x = step * (i + 0.5) + 0.15
    const l = x - 1.03, r = x + 1.03
    panel(f, i * step, 10.5, l, 14.52, 0, stone)
    panel(f, r, 10.5, (i + 1) * step, 14.52, 0, stone)
    panel(f, l, 10.5, r, 10.72, 0, stone)
    panel(f, l, 14.14, r, 14.52, 0, stone)
    lightWell(f, x, 10.72, 2.06, 3.42, true)
  }
  for (let i = 3; i <= 8; i++) {
    const x = i * step
    f.box(x - 0.47, 10.5, 0, x + 0.47, 14.45, 0.14, joint)
    relief(f, x, 10.52, 1.1)
    // Only the tops of the scroll capitals are in frame.
    f.box(x - 0.8, 8.12, 0.26, x + 0.8, 8.35, 0.58, light)
    for (const dx of [-0.51, 0.51]) f.box(x + dx - 0.22, 7.89, 0.3, x + dx + 0.22, 8.25, 0.63, shade)
  }
  f.box(2.66 * step, 10.18, 0.64, 8.34 * step, 10.52, 0.94, light)
}

function crown(f) {
  const w = f.length, step = w / 11
  panel(f, 0, 68.95, w, 91.68, 0, stone)
  for (let j = 0; j < 11; j++) {
    const x = (j + 0.5) * step
    panel(f, x - 0.89, 71.03, x + 0.89, 73.15, 0.06, glass, 9.375)
    panel(f, x - 1.17, 80.16, x + 1.17, 84.61, 0.06, sash)
    panel(f, x - 1.06, 80.27, x + 1.06, 84.61, 0.09, glass, 9.375)
    panel(f, x - 1.1, 82.16, x + 1.1, 82.32, 0.13, sash)
    const p = (k, r, z) => [x + r * Math.cos(k * Math.PI / 10), 84.6 + 0.77 * r * Math.sin(k * Math.PI / 10), z]
    for (let i = 0; i < 10; i++) {
      f.face([[x, 84.6, 0.09], p(i, 1.17, 0.09), p(i + 1, 1.17, 0.09)], glass, 9.375)
      f.face([p(i, 1.17, 0.21), p(i, 1.38, 0.21), p(i + 1, 1.38, 0.21), p(i + 1, 1.17, 0.21)], light)
    }
  }
  for (let i = 0; i <= 11; i++) {
    const x = Math.max(0.38, Math.min(w - 0.38, i * step))
    f.box(x - 0.39, 79.82, 0, x + 0.39, 86.04, 0.45, light)
    f.box(x - 0.58, 85.49, 0, x + 0.58, 86.12, 0.7, stone)
    f.box(x - 0.52, 79.82, 0, x + 0.52, 80.52, 0.62, stone)
  }
  for (const j of [3, 4, 7, 8]) relief(f, j * step, 65.13, 1.56)
  for (const [y, h, d, tint] of [[68.95, 69.6, 0.47, shade], [69.6, 70.1, 0.69, light],
    [74.25, 75.84, 0.46, shade], [75.84, 76.32, 0.82, light], [78.91, 79.45, 0.5, joint],
    [79.45, 79.82, 0.9, light], [86.1, 86.7, 0.66, shade], [86.7, 87.2, 0.84, light],
    [89.9, 90.46, 1.32, shade], [90.46, 91.23, 1.59, stone], [91.23, 91.68, 1.75, light]])
    f.box(-d / 3, y, -0.24, w + d / 3, h, d, tint)
  for (let i = 0; i < 55; i++) {
    const x = (i + 0.5) * w / 55
    f.box(x - 0.18, 88.69, 0, x + 0.18, 89.91, 1.1, light)
  }
}

export function draw(batch, spec) {
  shell(batch, spec)
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], grade)
  lower(frame)
  office(frame)
  crown(frame)
}
