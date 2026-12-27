import sites from './park-views.json' with { type: 'json' }
import { clamp, constrain, rad } from './geo.js'

// A management polygon may extend well beyond the modeled grounds. Only
// offer a street entrance when there is a separately checked walk target.
const walks = new Map(
  Object.entries({
    B016: 'maria',
    B045: 'heisser',
    Q002: 'grover',
    M014: 'jackie',
    M056: 'morningside',
    M058: 'marcus',
    M077: 'grange',
    M039: 'farm',
    B073: 'prospect',
    B032: 'fortgreene',
    R116: 'snug',
    X040: 'poe',
    M081: 'schurz',
    Q099: 'unisphere',
    M089: 'union-park',
    M008: 'bryant',
    M098: 'washington-square',
    B395: 'knoll',
    B040: 'armyp',
    B169: 'coney',
    M010: 'arcade',
  }),
)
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
  return { id, name, type, x, z, view, acres, entranceWalk: walks.get(id), borough: names[id[0]] }
})
export const property = (id) => properties.find((item) => item.id === id.toUpperCase())
