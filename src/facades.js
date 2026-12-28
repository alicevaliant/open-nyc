import { clamp } from './geo.js'

// MVT exteriors run clockwise on the map: (dz,-dx) points outward. Only admit a shop on an exposed wall
// parallel to a nearby street. A wall facing across a courtyard is not a shop.
export function frontage(roads, fit) {
  const buckets = new Map(),
    cell = 48,
    key = (i, j) => i * 65536 + j
  for (let k = 0; k < roads.length; k += 6) {
    const x = roads[k],
      z = roads[k + 1],
      X = roads[k + 2],
      Z = roads[k + 3]
    const length = Math.hypot(X - x, Z - z)
    if (length < 2) continue
    const r = { x, z, dx: (X - x) / length, dz: (Z - z) / length, length, w: roads[k + 4] }
    for (
      let i = Math.floor((Math.min(x, X) - 24) / cell);
      i <= Math.floor((Math.max(x, X) + 24) / cell);
      i++
    )
      for (
        let j = Math.floor((Math.min(z, Z) - 24) / cell);
        j <= Math.floor((Math.max(z, Z) + 24) / cell);
        j++
      ) {
        const id = key(i, j)
        if (!buckets.has(id)) buckets.set(id, [])
        buckets.get(id).push(r)
      }
  }
  return (x, z, dx, dz) => {
    const nearby = buckets.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    let best = Infinity,
      width = 0,
      slope = 0
    if (nearby)
      for (const r of nearby) {
        const parallel = r.dx * dx + r.dz * dz
        if (Math.abs(parallel) < 0.89) continue
        const u = r.x - x,
          v = r.z - z
        const t = -(u * dx + v * dz) / parallel
        if (t < -2 || t > r.length + 2) continue
        const distance = (u + r.dx * t) * dz - (v + r.dz * t) * dx
        if (distance < r.w + 1.2 || distance > r.w + 15 || distance >= best) continue
        width = r.w * 2
        best = distance
        slope = (r.dx * dz - r.dz * dx) / parallel
      }
    if (width && fit) {
      fit.nearby = nearby
      fit.depth = best - width / 2
      fit.slope = slope
    }
    return width
  }
}

// The same fitted bay coordinates drive both the wall shader and the local
// trim mesh. Store the role and pitch in the unused fraction of the kind
// channel. Binary fractions survive the +10 selection marker in Float32.
export const roles = ['plain', 'blank', 'side', 'shop', 'loft', 'row', 'glass', 'lobby']
export function wallPlan(length, height, kind, width, floors, year, front, use) {
  const total = height + 0.68
  const reported = total / Math.round(floors)
  const n =
    reported >= 2.65 && reported <= 5.5
      ? Math.round(floors)
      : Math.max(1, Math.round(total / (kind === 2 ? 3.95 : 3.28)))
  let role =
    length < 1.9
      ? 1
      : !width || length < 4 || n < 2
        ? 2
        : kind === 2
          ? 6
          : width <= 10 && n <= 5 && length <= 13
            ? 5
            : (year && year < 1940) || (n <= 8 && length >= 10)
              ? 4
              : 3
  if (role >= 3 && front && kind !== 2) role = roles.indexOf(front)
  // Tax-lot use overrides guessed shop windows, not party walls or courtyards.
  // A mixed lot can have shops downstairs and residential windows above.
  if (width && length >= 4 && total >= 2.65) {
    if (use === 'house') role = 5
    if (use === 'apartment' || use === 'office') role = 7
    if (use === 'mixed' || use === 'retail') role = 3
    if (use === 'other') role = 2
  }
  const bays = Math.max(1, Math.round(length / (kind === 2 ? 2.15 : role === 5 ? 2.45 : 2.85)))
  const pitch = clamp(Math.round((256 * total) / n), 512, 2047)
  const left = role === 5 ? 0 : -bays * 0.5
  const phase = left % 1 ? 2048 : 0
  return { left, bays, code: kind + (role * 4096 + phase + pitch) / 65536 }
}
export function wallStyle(code) {
  const bits = Math.round((code - Math.floor(code)) * 65536)
  return { style: roles[bits >> 12], pitch: (bits % 2048) / 256 }
}
