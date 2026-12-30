import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, deck = 42.48, seam = 6.5
const base = 0xd2cbb8, limestone = 0xcdbda5, trim = 0xeadcc4, buff = 0xb4a38d
const recess = 0x826f5c, frame = 0x423d38, glass = 0x61727a

// Keep the generated retail level, distant returns and unphotographed walls.
// Use the map winding and original 45 m plan to retain its pitch across the cut.
function wall(batch, a, b, edge, fit) {
  const f = rowFrame(batch, a, b, grade)
  const dx = a[0] - b[0], dz = a[1] - b[1], span = Math.hypot(dx, dz)
  const sun = (-dz * 0.86 - dx * 0.51) / span
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const plan = wallPlan(f.length, 45, 1, 9, 20, 1927, undefined, 'retail')
  function vertex(t, h) {
    const y = h + grade
    return batch.vertex((a[0] - t * dx) * TILE / 4096, y, (a[1] - t * dz) * TILE / 4096,
      base, light * (0.75 + 0.25 * (y + 2) / 47), plan.code, plan.left + (1 - t) * plan.bays)
  }
  const cut = edge === 0 ? 1 : edge === 1 ? 8 / plan.bays : 0
  if (cut < 1) batch.quad(vertex(1, -2 - grade), vertex(cut, -2 - grade), vertex(cut, deck), vertex(1, deck))
  if (cut > 0) {
    batch.quad(vertex(cut, -2 - grade), vertex(0, -2 - grade), vertex(0, seam), vertex(cut, seam))
    elevation(f, f.length * cut, edge === 1, fit)
  }
}

function elevation({ face, box }, width, side, fit) {
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, side ? 1 : 0.88)
  }
  panel(0, seam, width, deck, 0, limestone)
  const axes = side ? fit.returnAxes : fit.pairs.flatMap(x => [x - 0.95, x + 0.95])
  // Deep splayed stone jambs, dark liners, glazed double sash and projecting sill.
  function light(x, y, h, w, divided) {
    const l = x - w / 2, r = x + w / 2, t = y + h
    panel(l - 0.05, y - 0.05, r + 0.05, t + 0.05, 0.065, frame)
    panel(l + 0.05, y + 0.04, r - 0.05, t - 0.06, 0.078, glass, 9.375)
    panel(l, y + h * 0.51, r, y + h * 0.51 + 0.074, 0.09, frame)
    if (divided) panel(x - 0.042, y, x + 0.042, t, 0.1, frame)
    for (const [a, b] of [[l, l - 0.14], [r, r + 0.14]])
      face([[a, y, 0.065], [a, t, 0.065], [b, t + 0.08, 0.2], [b, y, 0.2]], a === l ? buff : recess)
    face([[l, t, 0.065], [r, t, 0.065], [r + 0.14, t + 0.08, 0.2], [l - 0.14, t + 0.08, 0.2]], frame)
    panel(l - 0.16, y - 0.11, r + 0.16, y, 0.21, trim)
    panel(l - 0.16, y - 0.17, r + 0.16, y - 0.11, 0.18, recess)
  }
  // Rustication below the frieze and raised belt at the base of the shaft.
  for (let i = 0; i < 7; i++) {
    const y = seam + 0.48 * i
    panel(0, y, width, y + 0.037, 0.02, recess)
    for (let x = i % 2 ? 0.38 : 0.96; x < width; x += 1.16)
      panel(x, y + 0.037, x + 0.023, y + 0.48, 0.02, buff)
  }
  for (const [y, h, z, c] of [[9.78, 0.17, 0.22, buff], [10.63, 0.26, 0.26, recess],
    [10.89, 0.21, 0.36, trim], [14.41, 0.22, 0.25, buff], [14.63, 0.25, 0.41, recess],
    [14.88, 0.21, 0.48, trim], [15.09, 0.15, 0.27, buff], [37.54, 0.2, 0.32, recess],
    [37.74, 0.25, 0.39, trim], [40.92, 0.27, 0.21, buff], [41.19, 0.19, 0.32, trim],
    [41.38, 0.41, 0.43, recess], [41.79, 0.37, 0.58, trim], [42.16, 0.19, 0.32, buff]])
    box(0, y, -0.03, width, y + h, z, c)
  box(0, deck - 0.2, -0.31, width, 42.89, 0.08, limestone)
  for (let x = 0.57; x < width; x += 1.09) {
    const p = i => [x + 0.275 * Math.cos(i * Math.PI / 4), 10.29 + 0.275 * Math.sin(i * Math.PI / 4), 0.042]
    for (let i = 0; i < 8; i++) face([[x, 10.29, 0.092], p(i), p(i + 1)], i < 4 ? trim : buff)
  }
  for (const [i, x] of axes.entries()) {
    const doubled = side && i === 1
    const w = doubled ? 1.93 : side && i < 3 ? 0.84 : 1.08
    if (side || Math.abs(x - width / 2) > 2) light(x, 7.11, 2.27, w, true)
    light(x, 11.52, 2.46, w, true)
    for (const y of fit.shaftSills) {
      light(x, y, 2.39, w, doubled)
      if (y > 16) {
        panel(x - w / 2, y - 1.19, x + w / 2, y - 0.36, 0.026, recess)
        panel(x - w / 2 + 0.063, y - 1.13, x + w / 2 - 0.063, y - 0.44, 0.04, buff)
      }
    }
    light(x, 38.46, 2.06, w, doubled)
    if (!i) continue
    const last = axes[i - 1]
    const r = x - w / 2 - 0.18, l = last + (side && i === 2 ? 1.14 : 0.68)
    if (r - l < 0.17) continue
    box(l, 15.28, -0.04, r, 37.52, r - l > 0.84 ? 0.28 : 0.18, limestone)
    box(l, 37.06, 0, r, 37.51, 0.31, trim)
    if (r - l > 0.74) {
      panel(l + 0.1, 11.58, r - 0.1, 13.91, 0.032, buff)
      panel(l + 0.17, 11.69, r - 0.17, 13.8, 0.054, limestone)
    }
  }
  if (!side) {
    const m = width / 2
    box(m - 2.08, 8.09, -0.02, m + 2.08, 10.12, 0.27, buff)
    box(m - 2.24, 7.99, 0, m + 2.24, 8.18, 0.39, trim)
    box(m - 2.24, 10.08, 0, m + 2.24, 10.27, 0.39, trim)
    for (const x of [m - 1.23, m + 1.23]) {
      const p = (i, s) => [x + 0.48 * s * Math.cos(i * Math.PI / 6), 9.11 + 0.68 * s * Math.sin(i * Math.PI / 6), 0.34]
      for (let i = 0; i < 12; i++) {
        face([p(i, 1), p(i + 1, 1), p(i + 1, 0.78), p(i, 0.78)], recess)
        face([[x, 9.11, 0.42], p(i, 0.76), p(i + 1, 0.76)], i < 6 ? trim : limestone)
      }
    }
    const shield = [[-0.55, 9.68], [0, 9.91], [0.55, 9.68], [0.49, 8.81], [0, 8.37], [-0.49, 8.81]]
    const relief = ([x, y]) => [m + x, y, 0.31]
    for (let i = 0; i < 6; i++)
      face([[m, 9.11, 0.49], relief(shield[i]), relief(shield[(i + 1) % 6])], i < 2 ? trim : recess)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  ring.forEach((a, i) => wall(batch, a, ring[(i + 1) % ring.length], i, fit))
  batch.flat(ring.map(p => p.map(t => t * TILE / 4096)), deck + grade, 0xb5ada2, 5)
}
