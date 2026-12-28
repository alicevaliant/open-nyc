import { Vector3 } from 'three'
import { clamp, constrain } from './geo.js'

// Wheel deltas are in pixels, lines or pages. Browser trackpad pinches arrive
// as much smaller Ctrl-wheel deltas. Accumulate in log space so +/− undo.
export function wheelDelta({ deltaMode, deltaY, ctrlKey }) {
  const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? 240 : 1
  return clamp(deltaY * unit * (ctrlKey ? 0.01 : 0.0016), -0.36, 0.36)
}

export function wheelZoom() {
  let remaining = 0
  return {
    get active() {
      return remaining !== 0
    },
    add(delta) {
      // A reversal should respond immediately, not fight a long queued scroll.
      if (delta * remaining < 0) remaining = 0
      remaining = clamp(remaining + delta, -0.7, 0.7)
    },
    step(dt) {
      const before = remaining
      remaining *= Math.exp(-dt / 0.055)
      if (Math.abs(remaining) < 0.0005) remaining = 0
      return Math.exp(before - remaining)
    },
    stop() {
      remaining = 0
    },
  }
}

// At street level use the lens, never a dolly through the scene. Three
// applies camera.zoom to the projection used for picking as well as drawing.
export function magnify(camera, scale) {
  camera.zoom = clamp(camera.zoom / scale, 1, 4)
  camera.updateProjectionMatrix()
}

// x and y are normalized device coordinates. Travel down the pointer ray,
// preserving the projected position of everything on it. For sky and shallow
// rays, limit lateral travel to four metres per metre of altitude change.
export function dolly(p, camera, ground, x, y, scale) {
  const ray = new Vector3(x, y, 0).unproject(camera).sub(camera.position)
  const down = Math.max(-ray.y, Math.hypot(ray.x, ray.z) / 4)
  const dx = ray.x / down,
    dz = ray.z / down
  const elevation = (drop) => ground(p.x + dx * drop, p.z + dz * drop)

  // Bisect between the camera and sea level to find the terrain under the
  // cursor. Ground is flat at zero outside Central Park.
  let near = 0,
    far = p.y
  for (let i = 0; i < 16; i++) {
    const mid = (near + far) / 2
    if (p.y - mid > elevation(mid)) near = mid
    else far = mid
  }

  // Clamp the vertical step first, so scrolling at the floor or ceiling
  // doesn't keep advancing horizontally.
  const target = constrain({ ...p, y: p.y + far * (scale - 1) })
  let drop = p.y - target.y
  if (target.y < elevation(drop) + 3) {
    let safe = 0
    for (let i = 0; i < 12; i++) {
      const mid = (safe + drop) / 2
      if (p.y - mid >= elevation(mid) + 3) safe = mid
      else drop = mid
    }
    drop = safe
  }
  p.x += dx * drop
  p.z += dz * drop
  p.y -= drop
  return constrain(p)
}
