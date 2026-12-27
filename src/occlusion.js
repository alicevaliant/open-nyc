import { wallQuad } from './shell.js'

// A street is mostly seen through narrow gaps between nearby buildings.
// On three rising cones around the eye, store the arcs completely covered
// by solid walls. A district beyond all blockers can be rejected only if
// its entire horizontal extent fits an arc and its roof is below that cone.
const reach = 165
const tau = 2 * Math.PI

export function streetShadows(camera) {
  const eye = camera.position
  if (eye.y > 80 || eye.y < 0) return null
  const tan = Math.tan((camera.fov * Math.PI) / 360)
  // A blocker must survive the near plane even at a corner of the screen.
  const clearance = camera.near * Math.hypot(1, tan, tan * camera.aspect) + 0.2
  const cones = [0.055, 0.22, 0.65].map((slope) => ({ slope, arcs: [] }))

  function wall(x, z, X, Z, top) {
    x -= eye.x
    X -= eye.x
    z -= eye.z
    Z -= eye.z
    const dx = X - x,
      dz = Z - z
    const cross = x * Z - z * X
    if (cross * cross <= clearance * clearance * (dx * dx + dz * dz)) return
    const far = Math.sqrt(Math.max(x * x + z * z, X * X + Z * Z))
    if (far > reach) return
    const a = Math.atan2(z, x),
      b = Math.atan2(Z, X)
    let lo = Math.min(a, b),
      hi = Math.max(a, b)
    if (hi - lo > Math.PI) [lo, hi] = [hi - tau, lo]
    for (const { slope, arcs } of cones) {
      if (top - eye.y < far * slope + 0.1) break
      arcs.push([lo, hi])
      if (lo < -Math.PI) arcs.push([lo + tau, hi + tau])
    }
  }
  function add(geometry, start, end) {
    const idx = geometry.index.array,
      p = geometry.attributes.position.array
    for (let j = start; j + 5 < end; j += 3) {
      if (!wallQuad(p, idx, j)) continue
      const a = idx[j] * 3,
        b = idx[j + 1] * 3,
        c = idx[j + 2] * 3
      wall(p[a], p[a + 2], p[b], p[b + 2], p[c + 1])
      j += 3
    }
  }
  function merge() {
    for (const { arcs } of cones) {
      arcs.sort((a, b) => a[0] - b[0])
      let n = 0
      for (const arc of arcs) {
        const prev = arcs[n - 1]
        if (prev && prev[1] >= arc[0]) prev[1] = Math.max(prev[1], arc[1])
        else arcs[n++] = arc
      }
      arcs.length = n
    }
  }
  function hidden(box) {
    const { min, max } = box
    if (min.y < -2) return false
    const x = (min.x + max.x) * 0.5 - eye.x,
      z = (min.z + max.z) * 0.5 - eye.z
    const dist = Math.sqrt(x * x + z * z)
    const w = max.x - min.x,
      h = max.z - min.z,
      r = 0.5 * Math.sqrt(w * w + h * h)
    if (dist - r <= reach + 1) return false
    const slope = (max.y - eye.y + 0.1) / (dist - r)
    for (const cone of cones) {
      if (slope >= cone.slope) continue
      if (!cone.arcs.length) return false
      const center = Math.atan2(z, x),
        spread = Math.asin(r / dist) + 0.0001
      for (const arc of cone.arcs) {
        if (arc[0] > center - spread) return false
        if (arc[1] >= center + spread) return true
      }
      return false
    }
    return false
  }
  return { add, merge, hidden, reach }
}
