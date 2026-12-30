import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x9f6958, shadow = 0x502e29, sill = 0xbe8870
const glazing = [0x395368, 0x2c465b, 0x405e73, 0x304758]

function toward([x, z], [u, v], t) {
  return [x + (u - x) * t, z + (v - z) * t]
}

// Round the changes in direction at 48th Street above the mapped plinth.
// Leave both arms and the long seam with the separate spine on the grid.
function shoulder(plan) {
  const outline = []
  for (const [i, corner] of plan.entries()) {
    const radius = [0.48, 1, 1.1, 3, 0.89, 0.9][i]
    if (!radius) {
      outline.push(corner)
      continue
    }
    function control(other) {
      const length = Math.hypot(other[0] - corner[0], other[1] - corner[1])
      return toward(corner, other, Math.min(radius / length, 0.48))
    }
    const a = control(plan.at(i - 1)), b = control(plan[i + 1])
    for (let j = 0; j <= 4; j++) {
      const t = j / 4
      outline.push(toward(toward(a, corner, t), toward(corner, b, t), t))
    }
  }
  return outline
}

export function draw(batch, { ring, fit: { roof, start, bands } }) {
  const [a, b] = ring
  const { face } = rowFrame(batch, a, b, -0.73)
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = (TILE / 4096) * Math.cos(theta), v = (TILE / 4096) * Math.sin(theta)
  const plan = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v])
  const top = shoulder(plan)
  const at = ([x, z], y) => [x, y, z]
  function panel(l, r, y, h, color, kind = 0) {
    face([at(l, y), at(r, y), at(r, h), at(l, h)], color, kind)
  }
  function cap(poly, y, color) {
    const ids = earcut(poly.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => at(poly[k], y)), color, 5)
  }
  for (const [i, p] of plan.entries()) panel(p, plan[(i + 1) % plan.length], -1.27, start, brick)
  cap(plan, start, shadow)
  cap(top, roof, 0x867970)

  // A continuous glass ribbon around each shoulder; shift the mullions out
  // by a few centimetres and pick out the lower arris of each spandrel.
  const step = (roof - start) / bands
  for (const [i, l] of top.entries()) {
    const r = top[(i + 1) % top.length]
    if (l === plan[9]) {
      panel(l, r, start, roof, shadow)
      continue
    }
    const dx = r[0] - l[0], dz = r[1] - l[1], length = Math.hypot(dx, dz)
    const panes = Math.max(1, Math.round(length / 1.58))
    function offset(d) {
      const [x, z] = toward(l, r, d / length)
      return [x - dz * 0.035 / length, z + dx * 0.035 / length]
    }
    for (let j = 0; j < bands; j++) {
      const y = start + j * step, low = y + 0.245 * step, high = y + 0.755 * step
      if (j === 0) panel(l, r, y, low, brick)
      panel(l, r, low, high, glazing[j % 4], 9.375)
      panel(l, r, high, high + 0.12, shadow)
      panel(l, r, high + 0.12, j === bands - 1 ? roof : low + step, brick)
      for (let k = 1; k < panes; k++) {
        const d = length * k / panes
        panel(offset(d - 0.036), offset(d + 0.036), low, high, 0x222d36)
      }
      if (length > 1.2) panel(offset(0), offset(length), low - 0.065, low, sill)
    }
  }
}
