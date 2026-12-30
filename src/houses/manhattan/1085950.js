import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, joint = 130
const buff = 0xc0a69b, stone = 0xb98471, lip = 0xdac3b6
const shadow = 0x3d3233, metal = 0x42383a, dark = 0x27252a

// Close this map part at its actual interface with the separate stepped crown.
// Keep unobserved returns procedural, including the long rear face.
function shell(m, ring) {
  const xy = ring.map(([u, v]) => [u * TILE / 4096, v * TILE / 4096])
  const roof = xy.map(([x, z]) => m.vertex(x, joint, z, 0xc9b3a5, 1, 5))
  for (const i of earcut(xy.flat())) m.indices.push(roof[i])
  for (let i = 1; i < xy.length; i++) {
    const [x, z] = xy[i], [u, v] = xy[(i + 1) % xy.length]
    const w = Math.hypot(x - u, z - v)
    const { code, bays, left } = wallPlan(w, joint, 2, w, 0, 1987)
    const point = (a, y, b, s) => m.vertex(a, y, b, 0xa08769, y < 0 ? 0.68 : 0.92, code, s)
    m.quad(point(x, -2, z, left), point(u, -2, v, left + bays),
      point(u, joint, v, left + bays), point(x, joint, z, left))
  }
}

export function draw(m, { ring, fit }) {
  shell(m, ring)
  const { length, face, box } = rowFrame(m, ring[0], ring[1], grade)
  const { base, floorPitch, rows } = fit, span = length / 7, height = joint - grade
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // Continuous stone uprights frame seven dark vertical strips. Corner bays
  // on either side are not part of this polygon.
  for (let i = 0; i <= 7; i++) {
    const x = i * span, l = Math.max(0, x - 0.73), r = Math.min(length, x + 0.73)
    // Preserve the original mounting plane behind the existing 5.94 m slot.
    const mount = i === 3
    box(l, mount ? 4.85 : -1.32, -0.89, r, base, 0.04, buff)
    if (!mount) box(l, -0.24, 0.04, r, 0.36, 0.071, 0x947d74)
    box(l, base, -0.26, r, height, 0.05, stone)
    for (const t of [l + 0.05, r - 0.08]) box(t, base, 0.05, t + 0.03, height, 0.078, 0xc99882)
  }
  for (let i = 0; i < 7; i++) {
    const x = (i + 0.5) * span, l = x - span / 2 + 0.73, r = x + span / 2 - 0.73
    // Only the heads of the lower openings can be read through the scaffolding.
    const mount = i === 2 || i === 3
    panel(l, mount ? 4.85 : -1.32, r, 6.45, -0.88, dark)
    if (!mount) box(l, -0.45, -0.88, r, 0.03, 0.04, shadow)
    box(l, 6.45, -0.9, r, 8.64, 0.04, buff)
    box(l, 9.38, -0.32, r, 10.94, 0.04, buff)
    panel(l, 8.64, r, 9.38, -0.26, dark)
    for (let j = 1; j < 5; j++) {
      const y = 8.64 + j * 0.14
      box(l, y, -0.25, r, y + 0.048, -0.18, metal)
    }
    box(l, 10.85, -0.3, r, 11.04, 0.09, lip)
    panel(l, 11.04, r, 13.46, -0.23, 0x536070, 9.375)
    for (const t of [l, x - 0.06, r - 0.12]) box(t, 11.04, -0.25, t + 0.12, 13.46, -0.14, metal)
    box(l, 13.46, -0.28, r, base, 0.04, buff)
    box(l, 13.42, 0.04, r, 13.61, 0.26, shadow)
    box(l, 13.61, 0.04, r, 13.87, 0.3, lip)

    panel(l, base, r, height, -0.22, 0x534748)
    box(x - 0.05, base, -0.22, x + 0.05, height, -0.075, metal)
    for (let j = 0; j < rows; j++) {
      const y = base + j * floorPitch + 0.86, h = y + 2.12
      panel(l + 0.05, y, x - 0.05, h, -0.157, 0x748696, 9.375)
      panel(x + 0.05, y, r - 0.05, h, -0.157, 0x788796, 9.375)
      box(l, y - 0.1, -0.22, r, y, -0.08, metal)
      box(l, h, -0.22, r, h + 0.1, -0.1, metal)
    }
  }
  box(2 * span + 0.73, -1.32, -0.88, 4 * span - 0.73, 4.85, 0, dark)
  for (const y of [6.45, 10.07, 14.42]) box(0, y, 0.04, length, y + 0.06, 0.059, 0x8b746a)
  box(0, base - 0.27, -0.22, length, base, 0.21, shadow)
  box(0, base, -0.22, length, base + 0.19, 0.24, lip)
}
