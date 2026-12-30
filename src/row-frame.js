import { TILE } from './geo.js'

// Opt in on front panels only. Keep the same X across adjoining patches.
export const brickFace = 0.125

// Local x follows a frontage or the lane, +z projects toward the viewer.
// Only the final mesh is rounded to float32, not the control points.
export function rowFrame(m, a, b, grade = 0) {
  const unit = TILE / 4096
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const span = Math.hypot(dx, dz),
    u = dx / span,
    v = dz / span
  function face(points, color, kind = 0, light = 1) {
    const ids = points.map(([x, y, z]) =>
      m.vertex(
        a[0] * unit + u * x - v * z,
        grade + y,
        a[1] * unit + v * x + u * z,
        color,
        light,
        kind,
        // Glass: negative distance from the left seam, rather than a city-scale projection.
        kind > 9.125 ? -x : kind === brickFace ? x : 0,
      ),
    )
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  function box(l, y, z, r, h, d, color, kind = 0) {
    const ring = (t) => [
      [l, y, t],
      [r, y, t],
      [r, h, t],
      [l, h, t],
    ]
    const front = ring(d),
      back = ring(z)
    face(front, color, kind)
    face(back, color, kind, 0.82)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], back[j], back[i]], color, kind, [0.56, 0.83, 1.06, 0.74][i])
    }
  }
  return { face, box, length: span * unit }
}
