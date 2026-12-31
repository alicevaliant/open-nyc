import { wallQuad } from './shell.js'

// A street is mostly seen through narrow gaps between nearby buildings.
// On three rising cones around the eye, store the arcs completely covered
// by solid walls. A district beyond all blockers can be rejected only if
// its entire horizontal extent fits an arc and its roof is below that cone.
const reach = 165
const tau = 2 * Math.PI

// Each live geometry remembers only the last projection of its districts.
// A turn changes the frustum, but not a wall's angle around the eye.
const projections = new WeakMap()

function emptyCones() {
  return [0.055, 0.22, 0.65].map((slope) => ({ slope, arcs: [] }))
}

export function streetShadows(camera) {
  const eye = camera.position
  if (eye.y > 80 || eye.y < 0) return null
  const tan = Math.tan((camera.fov * Math.PI) / 360)
  // A blocker must survive the near plane even at a corner of the screen.
  const clearance = camera.near * Math.hypot(1, tan, tan * camera.aspect) + 0.2
  const cones = emptyCones()

  function wall(local, x, z, X, Z, top) {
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
    for (const { slope, arcs } of local) {
      if (top - eye.y < far * slope + 0.1) break
      arcs.push([lo, hi])
      if (lo < -Math.PI) arcs.push([lo + tau, hi + tau])
    }
  }
  // Only wall recognition survives a change of viewpoint. Remember offsets
  // into the live index, not positions, angles or visibility decisions.
  function wallOffsets(idx, p, start, end) {
    const offsets = []
    for (let j = start; j + 5 < end; j += 3) {
      if (!wallQuad(p, idx, j)) continue
      offsets.push(j)
      j += 3
    }
    return Uint32Array.from(offsets)
  }
  function project(idx, p, offsets) {
    const local = emptyCones()
    for (const j of offsets) {
      const a = idx[j] * 3,
        b = idx[j + 1] * 3,
        c = idx[j + 2] * 3
      wall(local, p[a], p[a + 2], p[b], p[b + 2], p[c + 1])
    }
    merge(local)
    return local
  }
  function add(geometry, start, end) {
    const { index } = geometry,
      { position } = geometry.attributes
    let cached = projections.get(geometry)
    // Selection masks edit the live index; ground lifts edit positions.
    // Replacement buffers can start at the same version as their predecessors.
    if (
      !cached ||
      cached.index !== index ||
      cached.position !== position ||
      cached.idx !== index.array ||
      cached.p !== position.array ||
      cached.indexVersion !== index.version ||
      cached.positionVersion !== position.version
    ) {
      cached = {
        index,
        position,
        idx: index.array,
        p: position.array,
        indexVersion: index.version,
        positionVersion: position.version,
        walls: new Map(),
        ranges: new Map(),
      }
      projections.set(geometry, cached)
    }
    if (
      !Object.is(cached.x, eye.x) ||
      cached.y !== eye.y ||
      !Object.is(cached.z, eye.z) ||
      cached.clearance !== clearance
    ) {
      cached.x = eye.x
      cached.y = eye.y
      cached.z = eye.z
      cached.clearance = clearance
      cached.ranges.clear()
    }
    let range = cached.ranges.get(start)
    if (!range || range.end !== end) {
      let walls = cached.walls.get(start)
      if (!walls || walls.end !== end) {
        walls = { end, offsets: wallOffsets(index.array, position.array, start, end) }
        cached.walls.set(start, walls)
      }
      range = { end, local: project(index.array, position.array, walls.offsets) }
      cached.ranges.set(start, range)
    }
    // The final merge may extend an arc across several districts. Never
    // let that extension survive when the neighbouring district disappears.
    for (let i = 0; i < cones.length; i++) {
      for (const arc of range.local[i].arcs) cones[i].arcs.push([arc[0], arc[1]])
    }
  }
  function merge(groups = cones) {
    for (const { arcs } of groups) {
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
