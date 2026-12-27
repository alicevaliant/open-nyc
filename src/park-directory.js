import sites from './park-views.json' with { type: 'json' }
import { clamp, constrain, rad } from './geo.js'

const names = { B: 'Brooklyn', Q: 'Queens', R: 'Staten Island', X: 'The Bronx', M: 'Manhattan' }
// Targets are inside the largest *management* polygon. Never land a
// pedestrian here: even a park may contain private buildings and water.
export const properties = sites.map(([id, name, type, x, z, radius, acres]) => {
  const yaw = 29 * rad,
    y = clamp(radius * 1.65, 85, 1500),
    distance = 0.82 * y
  const view = constrain({
    x: x - Math.sin(yaw) * distance,
    z: z + Math.cos(yaw) * distance,
    y,
    yaw,
    pitch: Math.atan2(y - 3, distance),
  })
  // Re-aim after the city boundary constrains the approach (Conference House Park).
  view.yaw = Math.atan2(x - view.x, view.z - z)
  view.pitch = Math.atan2(y - 3, Math.hypot(x - view.x, z - view.z))
  return { id, name, type, x, z, view, acres, borough: names[id[0]] }
})
export const property = (id) => properties.find((item) => item.id === id.toUpperCase())
