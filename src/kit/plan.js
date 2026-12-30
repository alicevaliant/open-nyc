import { TILE } from '../geo.js'

// Put the survey's first point at the origin and its first edge along +x.
// Keep ring order: callers use the same indices for fitted walls and roofs.
function projectRing(ring, side) {
  const [[x, z], [u, v]] = ring
  const dx = u - x, dz = v - z
  const scale = TILE / 4096 / Math.hypot(dx, dz)
  return ring.map(([a, b]) => [
    ((a - x) * dx + (b - z) * dz) * scale,
    ((b - z) * dx - (a - x) * dz) * scale * side,
  ])
}

// [x, z] in rowFrame metres; positive z projects toward the viewer.
export const frontPlan = ring => projectRing(ring, 1)

// [x, depth] for sections measured back from the façade.
export const depthPlan = ring => projectRing(ring, -1)
