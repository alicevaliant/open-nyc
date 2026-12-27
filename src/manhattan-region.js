import { project } from './geo.js'

export const villageLocation = [-73.9972, 40.73082]
export const villageCenter = project(...villageLocation)
export const villageRadius = 380
export const villageDisk = (x, z) => Math.hypot(x - villageCenter.x, z - villageCenter.z) < villageRadius

// Cross sections [z, west x, east x] in local metres. Run the cut through
// open water on the bundled OpenFreeMap tiles, west of Roosevelt Island and
// between the Manhattan and Brooklyn piers. This retains both waterfronts;
// the borough digit alone would also include other islands.
const corridor = [
  [-6900, 250, 5100],
  [-5000, -600, 4030],
  [-3700, -980, 3160],
  [-2400, -1220, 2940],
  [-1400, -1420, 3110],
  [400, -1760, 2530],
  [550, -1800, 2110],
  [1000, -1800, 580],
  [1750, -1700, -160],
]

// Use the same rotated axis as src/uptown.js. The 23rd Street split is
// a work queue boundary, not a neighborhood or borough definition.
export function manhattan(x, z) {
  const north = 0.484 * x - 0.875 * z
  if (north > 6125 || z < corridor[0][0]) return null
  for (let i = 1; i < corridor.length; i++) {
    const [end, west, east] = corridor[i]
    if (z > end) continue
    const [start, left, right] = corridor[i - 1]
    const t = (z - start) / (end - start)
    if (x >= left + t * (west - left) && x <= right + t * (east - right))
      return north >= 3000 ? 'midtown' : 'downtown'
    return null
  }
  return null
}
