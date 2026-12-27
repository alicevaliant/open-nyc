import { angle, clamp } from './geo.js'
import { citySurface } from './surfaces.js'
import { landing, stride } from './walk.js'
import { locationLabel } from './wayfinding.js'

// No new loader or animation loop. While landing, the viewport prioritizes
// this target and its existing tile callbacks wake the next frame.
export function pedestrian(view, p) {
  const ground = citySurface(view)
  function surface(x, z) {
    const y = ground(x, z)
    return y === null || !view.walkGrade ? y : view.walkGrade(x, z, y)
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
    if (!roads.length) return false
    view.street.update(target, roads)
    const entry = landing(roads, target, surface)
    if (!entry) return false
    Object.assign(p, entry)
    view.setWalking(true)
    return true
  }
  function look() {
    p.pitch = clamp(p.pitch, -1.48, 1.38)
    p.yaw = angle(p.yaw)
  }
  return {
    drop,
    look,
    label: () =>
      locationLabel(
        nearby(p, 35).map((t) => t.names),
        p,
      ),
    move(forward, right, dt, fast) {
      look()
      stride(p, surface, forward, right, dt * (fast ? 5.8 : 1.95))
    },
  }
}
