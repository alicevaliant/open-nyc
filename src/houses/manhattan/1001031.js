import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, stone = 0xede6d4, trim = 0xfff2d9, relief = 0xcebfa5
const frame = 0x342f30, reveal = 0x776553, shade = 0x918273

// Keep the two lower courses on the original clockwise shop plane. In particular,
// reversing its UVs would also reverse the bay phase under the fitted frontage.
function wall(batch, a, b, edge, fit) {
  const unit = TILE / 4096
  const dx = (b[0] - a[0]) * unit, dz = (b[1] - a[1]) * unit
  const length = Math.hypot(dx, dz)
  const street = edge === 0 || edge === 6, court = edge >= 2 && edge <= 4
  const plan = wallPlan(length, fit.cap, 1, street ? length : 0, 26, 1907, undefined, street ? 'retail' : undefined)
  const sun = (-dz * 0.86 - dx * 0.51) / length
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const top = edge === 0 ? fit.base + grade : fit.cap
  const v = (point, h, u) => batch.vertex(point[0] * unit, h, point[1] * unit, stone,
    light * (0.75 + 0.25 * (h + 2) / (fit.cap + 2)), court ? 0 : plan.code, u)
  const left = plan.left, right = left + plan.bays
  batch.quad(v(a, -2, left), v(b, -2, right), v(b, top, right), v(a, top, left))
}

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind, kind ? 1 : 0.82)
}

function sash(f, x, y, radius, height, low) {
  const a = x - radius, b = x + radius, l = y - height, h = y + height
  const z = low ? -0.34 : -0.225
  panel(f, a, l, b, h, z, low ? 0x3b4046 : 0x485365, 9.375)
  panel(f, a, y + 0.07, b, y + 0.16, z + 0.039, frame)
  for (const u of [a, b])
    f.face([[u, l, 0], [u, h, 0], [u, h, z], [u, l, z]], reveal)
  f.face([[a, h, z], [b, h, z], [b, h, 0], [a, h, 0]], frame)
  f.face([[a, l, z], [b, l, z], [b, l, 0.11], [a, l, 0.11]], relief)
  panel(f, a - 0.06, l - 0.115, b + 0.06, l, 0.11, trim)
  panel(f, a, h - 0.085, b, h, z + 0.042, frame)
  if (low) {
    for (const u of [a, b]) panel(f, u - 0.06, l, u + 0.06, h, 0.08, trim)
    f.face([[a - 0.13, h, 0.12], [b + 0.13, h, 0.12], [b + 0.18, h + 0.52, 0.12], [a - 0.18, h + 0.52, 0.12]], trim)
  }
}

function upper(f, { axes, centers, ledge, cap, base }) {
  const { length: w, box } = f
  let bottom = base
  for (const [i, y] of centers.entries()) {
    const low = i < 4, radius = low ? 0.68 : 0.61
    const height = i === 0 ? 1.32 : i === 17 ? 0.88 : 1.13
    const top = i + 1 === centers.length ? cap - grade : (y + centers[i + 1]) / 2
    panel(f, 0, bottom, w, y - height, 0, stone)
    panel(f, 0, y + height, w, top, 0, stone)
    let left = 0
    for (const x of axes) {
      panel(f, left, y - height, x - radius, y + height, 0, stone)
      sash(f, x, y, radius, height, low)
      left = x + radius
    }
    panel(f, left, y - height, w, y + height, 0, stone)
    bottom = top
  }
  for (let y = base + 0.22; y < 22.85; y += 0.57) {
    let left = 0
    for (const x of axes) {
      panel(f, left, y, x - 0.74, y + 0.047, 0.021, relief)
      left = x + 0.74
    }
    panel(f, left, y, w, y + 0.047, 0.021, relief)
  }
  for (const [y, h, depth, color] of [[9.95, 10.31, 0.31, relief], [10.31, 10.55, 0.47, trim],
    [14.23, 14.48, 0.21, trim], [18.03, 18.21, 0.17, relief], [22.31, 22.78, 0.25, trim],
    [70.41, 70.73, 0.29, relief], [70.73, 71.12, 0.46, trim], [74.22, 74.64, 0.22, relief],
    [74.64, 75.39, 0.32, shade], [75.39, 75.71, 0.67, relief], [75.71, ledge, 0.88, trim]])
    box(0, y, -0.085, w, h, depth, color)

  // The projecting blocks above the plain shaft align with the piers between pairs.
  for (const x of [1.08, 4.86, 10.22, 15.82, 21.41, 27.04, 32.65, 38.02, 41.57]) {
    box(x - 0.61, 71.51, -0.02, x + 0.61, 75.36, 0.22, relief)
    box(x - 0.47, 71.76, 0.18, x + 0.47, 73.5, 0.31, trim)
    box(x - 0.72, 73.52, 0.18, x + 0.72, 74.04, 0.45, trim)
    box(x - 0.46, 74.04, 0.22, x + 0.46, 75.39, 0.56, relief)
    box(x - 0.58, ledge, -0.07, x + 0.58, cap - grade, 0.2, relief)
    for (const dx of [-0.39, 0, 0.39])
      box(x + dx - 0.085, ledge, 0.17, x + dx + 0.085, cap - grade, 0.34, trim)
  }
}

export function draw(batch, { ring, fit }) {
  const unit = TILE / 4096
  const ids = ring.map(([x, z]) => batch.vertex(x * unit, fit.cap, z * unit, 0xb3a894, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(ids[i])
  for (const [i, p] of ring.entries()) wall(batch, ring[(i + 1) % ring.length], p, i, fit)
  upper(rowFrame(batch, ring[0], ring[1], grade), fit)
}
