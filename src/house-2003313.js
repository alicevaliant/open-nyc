import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

// Ogden Avenue at West 168th Street. Only the two middle wings and their
// north-facing outer returns are photo studies. Keep the courts in the plan.
const grade = -0.73, roof = 22.2
const brick = 0xd9c09f, light = 0xf5dfb7, buff = 0xbc9972, dark = 0x664a3f
const iron = 0x302d2a, band = 0x946947

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Straight fluting in the four middle shafts, nested keys in the outside ones.
function grille(f, x, y, h, outer) {
  panel(f, x - 0.46, y, x + 0.46, h, -0.031, dark)
  if (outer) {
    for (let i = 0; i < 3; i++) {
      const a = 0.402 - i * 0.137, t = h - 0.12 - i * 0.163
      for (const dir of [-1, 1]) {
        const p = x + dir * a
        panel(f, p - 0.029, y + 0.06, p + 0.029, t, -0.012, buff)
      }
      panel(f, x - a - 0.029, t, x + a + 0.029, t + 0.06, -0.012, buff)
    }
  } else {
    for (let i = -2; i <= 2; i++) panel(f, x + 0.18 * i - 0.026, y, x + 0.18 * i + 0.026, h, -0.012, buff)
  }
}

function sash(f, x, y, outer) {
  const h = y + 1.82
  panel(f, x - 0.46, y, x + 0.46, h, -0.131, 0x354350, 9.375)
  for (const t of [y + 0.67, y + 1.24]) panel(f, x - 0.46, t, x + 0.46, t + 0.052, -0.08, iron)
  for (const p of [-0.152, 0.152]) panel(f, x + p - 0.014, y + 0.72, x + p + 0.014, h, -0.082, iron)
  f.box(x - 0.47, y - 0.078, -0.18, x + 0.47, y, 0.092, outer ? buff : light)
  panel(f, x - 0.46, h, x + 0.46, h + 0.117, -0.02, buff)
}

function rail(f, x, y) {
  const { box } = f
  for (const h of [y, y + 0.5]) box(x - 0.59, h, 0.293, x + 0.59, h + 0.05, 0.346, iron)
  for (const dir of [-1, 1]) {
    const p = x + 0.562 * dir
    box(p - 0.025, y + 0.5, 0.03, p + 0.025, y + 0.55, 0.293, iron)
  }
  for (let i = -4; i <= 4; i++) panel(f, x + i * 0.14 - 0.021, y, x + i * 0.14 + 0.021, y + 0.5, 0.322, iron)
}

function shaft(f, x, first, outer, near) {
  // At the nearer wing an extra low row sits *below* the corbelled band.
  if (near) {
    sash(f, x, 3.41, false)
    if (outer) {
      f.face([[x - 0.46, 5.36, 0.052], [x + 0.46, 5.36, 0.052],
        [x + 0.314, 5.91, 0.052], [x - 0.314, 5.91, 0.052]], dark)
      for (let k = -2; k <= 2; k++) panel(f, x + 0.131 * k, 5.36, x + 0.131 * k + 0.042, 5.91, 0.074, buff)
    }
  }
  for (let i = first; i < 6; i++) {
    const y = 3.41 + i * 3.09
    sash(f, x, y, outer)
    grille(f, x, y + 1.94, i === 5 ? 22.86 : y + 3.01, outer && i < 5)
  }
  const y = 3.41 + first * 3.09
  if (outer) rail(f, x, y)
  f.box(x - 0.465, 3, -0.18, x + 0.465, 3.332, 0.056, brick)
  if (near) f.box(x - 0.467, 5.35, -0.18, x + 0.467, 6.422, 0.041, brick)
}

function crest(f, x, y) {
  const { box } = f
  box(x - 0.326, y, 0.025, x + 0.326, 23.42, 0.297, brick)
  box(x - 0.343, 23.42, -0.2, x + 0.343, 23.58, 0.306, dark)
  for (const i of [-1, 0, 1]) {
    const p = x + i * 0.203, low = 21.26 + 0.44 * Math.abs(i)
    panel(f, p - 0.06, low, p + 0.06, 23.42, 0.308, dark)
    box(p - 0.04, low + 0.083, 0.3, p + 0.04, 23.27 - 0.28 * Math.abs(i), 0.377, light)
    for (let j = 0; j < 3; j++) panel(f, p - 0.074, low - j * 0.149, p + 0.074, low - j * 0.149 + 0.065, 0.322, band)
  }
}

function elevation(f, near, side) {
  const { box, length: w } = f
  const first = near ? 1 : 0, line = near ? 6.32 : 3.23
  const axes = side ? [w - 1.91] : near ? [1.86, 4.99, 6.72, 8.34, 10.03, 13.05]
    : [1.8, 5.49, 7.33, 9.17, 11.0, 14.1]
  box(0, 3, -0.32, w, 22.94, -0.193, brick)
  let edge = 0
  for (const [i, x] of axes.entries()) {
    box(edge, 3, -0.216, x - 0.46, 22.94, 0.04, brick)
    shaft(f, x, first, !i || i === axes.length - 1, near)
    edge = x + 0.46
  }
  box(edge, 3, -0.216, w, 22.94, 0.04, brick)
  box(0, 22.86, -0.28, w, 23.03, 0.067, buff)
  box(0, line - 0.05, -0.1, w, line + 0.09, 0.194, light)
  for (let i = 1; i < w / 0.42; i++) {
    const x = i * 0.42
    if (x + 0.056 < w) box(x - 0.056, line - 0.311, 0.018, x + 0.056, line - 0.05, 0.163, buff)
  }
  if (side) {
    for (const x of [w - 3.1, w - 0.8, w - 0.45]) box(x - 0.064, 3.03, 0.03, x + 0.064, 23.29, 0.139, light)
  } else {
    for (const x of [0.69, axes[1] - 0.91, (axes[1] + axes[2]) / 2, (axes[2] + axes[3]) / 2,
      (axes[3] + axes[4]) / 2, axes[4] + 0.91, w - 0.432]) crest(f, x, line + 0.08)
    for (const x of [2.65, 2.89, w - 2.51, w - 2.27]) {
      box(x - 0.071, 3, 0.04, x + 0.071, 23.24, 0.153, light)
    }
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, grade)
  const p = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  const deck = p.map(([x, z]) => batch.vertex(x, grade + roof, z, 0x766d60))
  for (const i of earcut(p.flat())) batch.indices.push(deck[i])
  // Keep generated wall roles and UV direction on the remaining edges,
  // and beneath the visible brickwork where scaffolding hides the base.
  const street = new Set([0, 9, 15, 17, 21, 42, 50, 71])
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const [x, z] = p[j], [X, Z] = p[i]
    const dx = X - x, dz = Z - z, span = Math.hypot(dx, dz)
    const plan = wallPlan(span, 23, 1, street.has(i) ? 12 : 0, undefined, 1931, 'lobby')
    const sun = (-dz * 0.86 - dx * 0.51) / span
    const k = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const fit = i === 0 || i === 9 || i === 8 || i === 79
    const vertex = (u, v, y, t) => batch.vertex(u, y, v, 0xd4b290, 18 + k * (0.75 + 0.25 * (y + 2) / 25),
      plan.code, plan.left + t * plan.bays)
    const high = grade + (fit ? 3 : roof)
    batch.quad(vertex(x, z, -2, 0), vertex(X, Z, -2, 1), vertex(X, Z, high, 1), vertex(x, z, high, 0))
    if (fit) elevation(rowFrame(batch, ring[i], ring[j], grade), i === 0 || i === 79, i === 8 || i === 79)
  }
  for (const [l, r, d, end, h] of [[4.2, 9.7, 13.1, 15.5, 25.75], [28, 32, 13.4, 15.6, 25.77],
    [3, 6.5, 11.2, 12.7, 25.17], [34.3, 37.4, 11.2, 13, 24.97]]) {
    f.box(l, roof - 0.05, -end, r, h, -d, 0xa58a73)
  }
}
