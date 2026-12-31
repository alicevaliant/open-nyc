import { clamp } from './geo.js'
import { parkIndex } from './relief.js'
import { blocks } from './road-network.js'

export const eye = 1.68
const radius = 0.28
const reach = 180
const landingBudget = 96
const footprint = [
  [radius, 0],
  [-radius, 0],
  [0, radius],
  [0, -radius],
]

// Road buffers describe the curb; the surface distinguishes empty pavement from
// buildings, vehicles, and unloaded tiles. The base sidewalk works before detail loads.
const sidewalk = (h) => (h >= -1.04 && h <= -0.98) || (h >= -0.71 && h <= -0.64)

export function landing(tiles, target, surface) {
  // The mapped plaza is a pedestrian path, not a vehicle curb. Prefer the
  // surveyed stop only while the whole footprint still sits on that path.
  if (target.streetView?.entry) {
    const { yaw, pitch, deck, shop } = target.streetView
    // The 5.6 m shop view can be in the road. Prefer pavement on the same
    // sightline, keeping the first clear view if none of it is sidewalk.
    let fallback
    for (const step of shop ? [0, 1, 1.7, 2.3] : [0]) {
      const x = step ? target.x + step * Math.sin(yaw) : target.x,
        z = step ? target.z - step * Math.cos(yaw) : target.z,
        h = surface(x, z)
      let paved = sidewalk(h)
      if (
        h !== null &&
        (deck == null ? h >= -1.1 && h <= -0.6 : Math.abs(h - deck) < 0.05) &&
        footprint.every(([a, b]) => {
          const y = surface(x + a, z + b)
          if (!sidewalk(y)) paved = false
          return y !== null && Math.abs(y - h) < 0.38
        })
      ) {
        const entry = { x, z, y: h + eye, yaw, pitch }
        if (!shop || paved) return entry
        fallback ??= entry
      }
    }
    if (fallback) return fallback
    if (target.streetView.garden) return null
  }
  if (target.streetView?.plaza) {
    const { x, z } = target
    const path = (x, z) => Math.abs(surface(x, z) + 1.05) < 0.01
    if (path(x, z) && footprint.every(([a, b]) => path(x + 2 * a, z + 2 * b)))
      return { x, z, y: eye - 1.05, yaw: target.streetView.yaw, pitch: target.streetView.pitch }
  }
  const { runs } = blocks(tiles, target)
  const candidates = []
  const aimX = Math.sin(target.yaw ?? 0),
    aimZ = -Math.cos(target.yaw ?? 0)
  for (const { x, z, dx, dz, w, lo, hi, begin, finish, along } of runs) {
    if (hi - lo < 2) continue
    const at = clamp(along, lo + 1, hi - 1)
    const positions = new Set([at])
    for (const d of [-16, -8, 8, 16]) positions.add(clamp(at + d, lo + 1, hi - 1))
    if (begin) positions.add(Math.min(lo + 14, hi - 1))
    if (finish) positions.add(Math.max(hi - 14, lo + 1))
    for (const s of positions) {
      let dir = dx * aimX + dz * aimZ < 0 ? -1 : 1
      const next = finish ? hi - s : Infinity,
        last = begin ? s - lo : Infinity
      const corner = Math.min(next, last)
      if (corner < 48) dir = next < last ? 1 : -1
      // Prefer a visible junction ahead, not a spawn right on the curb ramp.
      const view = Math.min(18, Math.abs(corner - 16) * 0.65)
      for (const side of [-1, 1]) {
        for (const inset of [1.65, 2.9]) {
          const offset = side * (w + inset)
          const a = x + dx * s - dz * offset,
            b = z + dz * s + dx * offset
          const distance = Math.hypot(a - target.x, b - target.z)
          if (distance > reach || parkIndex(a, b) >= 0) continue
          const score = distance + view + (inset - 1.65) * 2 + (1 - dir * (dx * aimX + dz * aimZ)) * 2
          candidates.push({ x: a, z: b, dx: dx * dir, dz: dz * dir, score })
        }
      }
    }
  }
  candidates.sort((a, b) => a.score - b.score)
  let samples = 0
  for (const { x, z, dx, dz } of candidates) {
    if (samples >= landingBudget) break
    const h = surface(x, z)
    samples++
    if (!sidewalk(h)) continue
    const clear = (x, z) => {
      if (samples >= landingBudget) return false
      const next = surface(x, z)
      samples++
      return next !== null && next <= h + 0.25 && next >= h - 0.42
    }
    // Give the camera space on all sides and avoid pointing it into a wall.
    if (!footprint.every(([a, b]) => clear(x + 2 * a, z + 2 * b))) continue
    if (!clear(x + 2 * dx, z + 2 * dz) || !clear(x + 7 * dx, z + 7 * dz)) continue
    // A cart can fit between the sight probes, or a thin wall between the
    // centre and the outer margin. Check the footprint stride actually uses.
    if (!clear(x + 4.5 * dx, z + 4.5 * dz)) continue
    if (!footprint.every(([a, b]) => clear(x + a, z + b))) continue
    return { x, y: h + eye, z, yaw: Math.atan2(dx, -dz), pitch: 0.025 }
  }
  return null
}

// The tiled street may meet the bare city plane before near detail is ready.
// Permit that known seam in both directions, not arbitrary metre-high drops.
const street = (h) => h >= -1.04 && h <= -0.64
const base = (h) => Math.abs(h + 2) < 0.03
const streetSeam = (a, b) => (street(a) && base(b)) || (street(b) && base(a))
const walkable = (h, prev) =>
  h !== null && ((h >= prev - 0.44 && h <= prev + 0.38) || streetSeam(h, prev))

// Intersect the sightline with the same floors used for walking. Unlike
// steering, a click must never slide sideways or pick a spot behind a wall.
// Carry the previous grade along the route for stairs and split levels.
export function sightline(p, direction, surface) {
  const run = Math.hypot(direction.x, direction.z)
  if (!run || direction.y >= 0) return null
  const dx = direction.x / run,
    dz = direction.z / run
  const slope = direction.y / run
  const path = [{ x: p.x, y: p.y, z: p.z }]
  let grade = p.y - eye
  for (let i = 1; i <= 128; i++) {
    const distance = i * 0.25
    let x = p.x + distance * dx,
      z = p.z + distance * dz
    let h = surface(x, z, grade)
    const hit = h !== null && p.y + distance * slope <= h
    if (hit) {
      // On level ground aim exactly; on a riser use the tested step. A
      // narrow gap or corner at the exact hit can lie between two probes.
      const end = grade === h ? (h - p.y) / slope : distance
      if (end < 0.75) return null
      if (end !== distance) {
        x = p.x + end * dx
        z = p.z + end * dz
        h = surface(x, z, grade)
      }
    }
    // Do not use the temporary street-to-base seam as a shortcut.
    if (!walkable(h, grade) || streetSeam(h, grade)) return null
    for (const [a, b] of footprint) {
      const edge = surface(x + a, z + b, h)
      if (edge === null || edge > h + 0.38) return null
    }
    path.push({ x, y: h + eye, z })
    if (hit) return path
    grade = h
  }
  return null
}

// Follow the checked grades without bobbing or changing the direction of
// gaze. Wall time, not rendered frame count, sets the arrival time.
export function glide(p, path, start) {
  const duration = Math.min(620, 180 + 75 * Math.sqrt((path.length - 1) * 0.25))
  // Blend neighboring heights over half a metre; retain both endpoints.
  const heights = path.map(({ y }, i) =>
    i === 0 || i === path.length - 1 ? y : (path[i - 1].y + 2 * y + path[i + 1].y) / 4,
  )
  return (now) => {
    const t = clamp((now - start) / duration, 0, 1)
    const at = t * t * (3 - 2 * t) * (path.length - 1)
    const i = Math.min(path.length - 2, Math.floor(at))
    const a = path[i],
      b = path[i + 1]
    p.x = a.x + (b.x - a.x) * (at - i)
    p.z = a.z + (b.z - a.z) * (at - i)
    p.y = heights[i] + (heights[i + 1] - heights[i]) * (at - i)
    return t < 1
  }
}

export function stride(p, surface, forward, right, meters) {
  const from = surface(p.x, p.z)
  if (from === null) return
  let ground = p.y - eye
  // Near detail can appear between frames. Don't snap up if a solid object
  // replaces the surface underfoot; still let the player walk away from it.
  if (walkable(from, ground)) ground = from
  const scale = Math.min(meters, 1.5) / Math.max(1, Math.hypot(forward, right))
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  const dx = (forward * sin + right * cos) * scale
  const dz = (right * sin - forward * cos) * scale
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.3 - 1e-8)
  function move(a, b) {
    const x = p.x + a,
      z = p.z + b
    const h = surface(x, z)
    if (!walkable(h, ground)) return false
    for (const [ox, oz] of footprint) {
      const edge = surface(x + ox, z + oz)
      if (edge === null || (edge > h + 0.38 && !streetSeam(edge, h))) return false
    }
    p.x = x
    p.z = z
    ground = h
    return true
  }
  for (let i = 0; i < steps; i++) {
    const a = dx / steps,
      b = dz / steps
    if (move(a, b)) continue
    if (Math.abs(a) < 1e-6 || Math.abs(b) < 1e-6) break
    // Retain the unobstructed component instead of sticking to a wall or car.
    if (Math.abs(a) >= Math.abs(b)) {
      if (move(a, 0) || move(0, b)) continue
    } else if (move(0, b) || move(a, 0)) continue
    break
  }
  p.y = ground + eye
}
