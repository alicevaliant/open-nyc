// Work in horizontal metres, only at street refresh. A centerline cut alone
// misses the far edge of a diagonal sidewalk, or even an entire fork.
export function strip(road, start, end, left, right) {
  const { x, z, dx, dz } = road
  const points = [
    [start, left],
    [end, left],
    [end, right],
    [start, right],
  ].map(([s, t]) => [x + dx * s - dz * t, z + dz * s + dx * t])
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1])
  const along = x * dx + z * dz,
    across = z * dx - x * dz
  return {
    road,
    start,
    end,
    left,
    right,
    points,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
    planes: [
      [dx, dz, along + start],
      [-dx, -dz, -along - end],
      [-dz, dx, across + Math.min(left, right)],
      [dz, -dx, -across - Math.max(left, right)],
    ],
  }
}

// Keep convex pieces, so each can be drawn as a fan. A piece outside one
// plane is finished; only the inside needs to meet the remaining planes.
const eps = 1e-7
function subtract(poly, planes, out) {
  const first = out.length
  let inside = poly
  for (const [a, b, c] of planes) {
    let low = Infinity,
      high = -Infinity
    for (const [x, z] of inside) {
      const d = a * x + b * z - c
      low = Math.min(low, d)
      high = Math.max(high, d)
    }
    if (high <= eps) {
      // A separating plane: don't leave unnecessary splits in the input.
      out.length = first
      out.push(poly)
      return
    }
    if (low >= -eps) continue
    const keep = [],
      cut = []
    let prev = inside.at(-1),
      u = prev[0] * a + prev[1] * b - c
    for (const point of inside) {
      const v = point[0] * a + point[1] * b - c
      if ((u < -eps && v > eps) || (u > eps && v < -eps)) {
        const t = u / (u - v)
        const crossing = [prev[0] + t * (point[0] - prev[0]), prev[1] + t * (point[1] - prev[1])]
        keep.push(crossing)
        cut.push(crossing)
      }
      if (v <= eps) keep.push(point)
      if (v >= -eps) cut.push(point)
      prev = point
      u = v
    }
    out.push(keep)
    inside = cut
  }
}

// Do not let the nearest-road order (which changes as the camera moves)
// choose which set of concrete joints owns a corner.
export function priority(a, b) {
  const r = a.road,
    s = b.road
  return (
    s.w - r.w ||
    r.x - s.x ||
    r.z - s.z ||
    r.dx - s.dx ||
    r.dz - s.dz ||
    r.length - s.length ||
    a.left - b.left ||
    a.start - b.start
  )
}

export function overlaps(a, b) {
  return a.maxX > b.minX && a.minX < b.maxX && a.maxZ > b.minZ && a.minZ < b.maxZ
}

export function exposed(panel, masks) {
  let pieces = [panel.points]
  for (const mask of masks) {
    const next = []
    for (const poly of pieces) subtract(poly, mask.planes, next)
    pieces = next
    if (!pieces.length) break
  }
  // Return to the original street frame to preserve curb offsets and joints.
  const { x, z, dx, dz } = panel.road
  return pieces.map((poly) =>
    poly.map(([u, v]) => [(u - x) * dx + (v - z) * dz, (v - z) * dx - (u - x) * dz]),
  )
}
