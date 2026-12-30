import { parkIndex } from './relief.js'
import { angle, clamp } from './geo.js'
import { citySurface } from './surfaces.js'
import { eye, landing, sightline, stride } from './walk.js'
import { locationLabel } from './wayfinding.js'

// No new loader or animation loop. While landing, the viewport prioritizes
// this target and its existing tile callbacks wake the next frame.
export function pedestrian(view, p) {
  const ground = citySurface(view)
  let arriving = false
  function surface(x, z, previous = p.y - eye) {
    const y = ground(x, z, arriving ? -Infinity : previous)
    return y === null || !view.walkGrade ? y : view.walkGrade(x, z, y, arriving ? undefined : previous)
  }
  function nearby(point, reach) {
    const tiles = new Set()
    for (const dx of [-reach, 0, reach])
      for (const dz of [-reach, 0, reach]) {
        const tile = view.tileAt(point.x + dx, point.z + dz)
        if (tile) tiles.add(tile[0].userData)
      }
    return [...tiles]
  }
  function drop(target) {
    if (!view.tileAt(target.x, target.z)) return false
    const roads = nearby(target, 200)
      .map((t) => t.roads)
      .filter((r) => r.length)
    const i = parkIndex(target.x, target.z)
    const garden = i >= 0 && view.parkSurface?.(i)
    if (target.streetView?.garden && !garden) return false
    if (!roads.length && !garden) return false
    view.street.update(target, roads)
    // The interior of the park can be far beyond the sidewalk search
    // radius. Prefer the aimed ground here, never a roof or open water.
    arriving = true
    let entry
    if (garden && !target.streetView && garden !== 8) {
      const deck = view.ground(target.x, target.z)
      const h = surface(target.x, target.z)
      if (h !== null && Math.abs(h - deck) < 0.35)
        entry = landing(
          [],
          { ...target, streetView: { entry: true, yaw: target.yaw, pitch: target.pitch, deck: h } },
          surface,
        )
    }
    entry ??= landing(roads, target, surface)
    arriving = false
    if (!entry) return false
    Object.assign(p, entry)
    view.setWalking(true)
    return true
  }
  // Stand exactly where somebody stood before, or not at all: never on the next street over.
  // Undefined until the block has loaded, false if the ground is not where it was.
  function restore(q) {
    if (!view.tileAt(q.x, q.z)) return
    const roads = nearby(q, 200)
      .map((t) => t.roads)
      .filter((r) => r.length)
    const i = parkIndex(q.x, q.z)
    if (!roads.length && !(i >= 0 && view.parkSurface?.(i))) return
    view.street.update(q, roads)
    const deck = surface(q.x, q.z, q.y - eye)
    if (deck === null || !(Math.abs(deck + eye - q.y) <= 0.05)) return false
    Object.assign(p, { x: q.x, y: deck + eye, z: q.z, yaw: q.yaw, pitch: q.pitch })
    look()
    view.setWalking(true)
    return true
  }
  function look() {
    p.pitch = clamp(p.pitch, -1.48, 1.38)
    p.yaw = angle(p.yaw)
  }
  return {
    drop,
    restore,
    look,
    path: (direction) => sightline(p, direction, surface),
    label: () =>
      locationLabel(
        nearby(p, 35).map((t) => t.names),
        p,
      ),
    move(forward, right, dt, fast) {
      look()
      if (forward || right) stride(p, surface, forward, right, dt * (fast ? 5.8 : 1.95))
    },
  }
}
