import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const stone = 0xcdbfab, trim = 0xeadcc8, block = 0xb2a696, joint = 0x948878
const shade = 0x645949, dark = 0x37343a, frame = 0x312e2c, pane = 0x46545d
const grade = -0.68

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Deep masonry returns behind the paired central lights and narrower side sashes.
function opening(f, x, w, lo, hi, base, top, door, pediment) {
  const a = x - w, b = x + w, z = door ? -0.62 : -0.27
  const lower = lo < 2
  panel(f, a, base, b, lo, 0, lower ? block : stone)
  panel(f, a, hi, b, top, 0, stone)
  for (const u of [a, b])
    f.face([[u, lo, 0], [u, hi, 0], [u, hi, z], [u, lo, z]], shade)
  for (const y of [lo, hi])
    f.face([[a, y, z], [b, y, z], [b, y, 0], [a, y, 0]], y === lo ? block : shade)
  panel(f, a, lo, b, hi, z, pane, 9.375)
  const n = lower ? 5 : 4
  for (let j = 1; j < n; j++) {
    const u = a + 2 * w * j / n
    panel(f, u - 0.055, lo, u + 0.055, hi, z + 0.033, lower ? block : frame)
    if (!lower && j !== 2) {
      f.box(u - 0.13, lo, z, u + 0.13, hi, 0.055, stone)
      f.box(u - 0.19, hi - 0.17, -0.1, u + 0.19, hi, 0.13, trim)
    }
  }
  for (const k of lower ? [0.32, 0.64, 0.84] : [0.55]) {
    const y = lo + k * (hi - lo)
    panel(f, a, y - 0.046, b, y + 0.046, z + 0.059, lower ? block : frame)
  }
  if (lower) {
    // Shallow segmental lintel over the transom.
    for (let i = -4; i < 4; i++) {
      const p = j => [x + j * w / 4, hi - 0.018 * j * j, 0.035]
      f.face([p(i), p(i + 1), [p(i + 1)[0], hi + 0.21, 0.035], [p(i)[0], hi + 0.21, 0.035]], trim)
    }
    if (door) portal(f, x)
    return
  }
  f.box(a - 0.14, lo - 0.13, -0.09, b + 0.14, lo, 0.18, trim)
  if (pediment) {
    f.box(a - 0.15, hi + 0.05, 0, b + 0.15, hi + 0.25, 0.23, trim)
    for (const sign of [-1, 1]) {
      const u = x + sign * 1.64
      f.face([[x, hi + 0.24, 0.13], [u, hi + 0.24, 0.13], [x, hi + 0.86, 0.13]], joint)
      f.face([[u, hi + 0.23, 0.28], [x, hi + 0.85, 0.28], [x, hi + 1.01, 0.28], [u, hi + 0.39, 0.28]], trim)
    }
  }
}

function portal(f, x) {
  const { box } = f
  for (let i = 0; i < 4; i++) box(x - 1.9, -0.23, -0.48, x + 1.9, 0.16 * (i + 1), 1.17 - i * 0.29, block)
  box(x - 1.07, 0.64, -0.6, x + 1.07, 3.48, -0.25, 0x1b4266)
  box(x - 0.035, 0.64, -0.25, x + 0.035, 3.48, -0.22, dark)
  for (const sign of [-1, 1]) {
    const u = x + sign * 1.26, v = x + sign * 2.09
    box(u - 0.18, 0.64, -0.53, u + 0.18, 3.5, 0.03, trim)
    box(v - 0.24, 4.03, -0.04, v + 0.24, 5.35, 0.38, joint)
    box(v - 0.3, 4.76, 0.35, v + 0.3, 5.35, 0.68, block)
    box(v - 0.26, 5.63, 0.28, v + 0.26, 7.08, 0.86, block)
  }
  box(x - 1.6, 3.48, -0.5, x + 1.6, 3.71, 0.19, trim)
  box(x - 2.75, 5.34, -0.09, x + 2.75, 5.7, 1.03, trim)
  box(x - 2.04, 5.7, 0.45, x + 2.04, 6.54, 0.8, stone)
  box(x - 2.04, 6.54, 0.44, x + 2.04, 6.69, 0.89, trim)
}

function range(f, axes, entry, fit) {
  const w = f.length, { box } = f
  for (const [i, x] of axes.entries()) {
    const end = axes.length === 1 || i === entry
    const l = i ? (axes[i - 1] + x) / 2 : 0
    const r = i + 1 < axes.length ? (axes[i + 1] + x) / 2 : w
    const half = end ? 2.17 : 2.4
    const door = i === entry
    for (const [b, t, radius] of [[-1, 5.6, door ? 1.58 : half], [5.6, fit.ledge, half]]) {
      panel(f, l, b, x - radius, t, 0, stone)
      panel(f, x + radius, b, r, t, 0, stone)
      if (end || b < 0) {
        for (let y = b + 0.55; y < t; y += 0.58) {
          panel(f, l, y - 0.045, x - radius, y, 0.012, joint)
          panel(f, x + radius, y - 0.045, r, y, 0.012, joint)
        }
      }
    }
    opening(f, x, door ? 1.58 : half, door ? 0.64 : 1.12, 4.96, -1, 5.6, door)
    for (const [j, [lo, hi]] of fit.lights.entries())
      opening(f, x, half, lo, hi, j ? fit.lights[j - 1][1] + 0.66 : 5.6,
        j < 3 ? hi + 0.66 : fit.ledge, false, j === 1 && !end)
    for (const u of [x - half - 0.29, x + half + 0.29]) {
      box(u - 0.19, 10.91, -0.08, u + 0.19, 23.27, 0.17, trim)
      box(u - 0.31, 22.94, 0.09, u + 0.31, 23.36, 0.29, trim)
      if (end) {
        const v = u + Math.sign(u - x) * 0.89
        box(v - 0.23, 21.78, 0, v + 0.23, 23.95, 0.23, block)
        box(v - 0.41, 22.59, 0, v + 0.41, 23.72, 0.32, trim)
      }
    }
    box(x - 1.32, 19.05, 0, x + 1.32, 19.68, 0.08, block)
    panel(f, x - 1.22, 19.14, x + 1.22, 19.59, 0.092, stone)
    if (end) box(l, fit.ledge, -0.38, r, fit.parapet, 0.07, stone)
  }
  for (const [y, h, d, color] of [[5.31, 5.61, 0.17, block], [10.22, 10.51, 0.16, block],
    [10.52, 10.98, 0.27, trim], [23.43, 23.78, 0.26, trim], [24.05, 25.64, 0.14, dark],
    [25.56, 25.81, 0.61, dark], [25.81, 26.01, 0.69, joint], [26.01, 26.39, 0.33, trim]])
    box(0, y, -0.085, w, h, d, color)
  for (let x = 0.25; x < w - 0.18; x += 0.72)
    box(x - 0.15, 24.78, 0.14, x + 0.15, 25.56, 0.43, shade)
  box(0, fit.roof, -0.24, w, fit.ledge, -0.03, joint)
  const a = 1.5, b = w - 1.5
  f.face([[a, fit.ledge, 0], [b, fit.ledge, 0], [b, 28.65, -1.56], [a, 28.65, -1.56]], dark, 5)
  f.face([[a, fit.roof, -1.56], [b, fit.roof, -1.56], [b, 28.65, -1.56], [a, 28.65, -1.56]], shade)
  for (const x of [a, b]) f.face([[x, fit.roof, 0], [x, fit.ledge, 0], [x, 28.65, -1.56], [x, fit.roof, -1.56]], shade)
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096
  const ids = ring.map(([x, z]) => batch.vertex(x * unit, grade + fit.roof, z * unit, 0x79736c, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(ids[i])
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length], f = rowFrame(batch, a, b, grade)
    if (i === 0) range(f, fit.east, 4, fit)
    else if (i === 1) range(f, fit.north, 0, fit)
    else if (i === 3 || i === 22) range(f, [i === 3 ? fit.westEnd : fit.southEnd], -1, fit)
    else {
      const top = i === 2 || i === 23 ? fit.parapet : fit.roof
      const p = wallPlan(f.length, top + grade, 1, 0, 5)
      const v = (pt, y, u) => batch.vertex(pt[0] * unit, y, pt[1] * unit, stone, 0.83, p.code, u)
      batch.quad(v(a, -2, p.left), v(b, -2, p.left + p.bays), v(b, top + grade, p.left + p.bays), v(a, top + grade, p.left))
    }
  }
}
