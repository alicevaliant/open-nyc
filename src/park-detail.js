import { playYards } from './play-yards.js'
import { courts } from './courts.js'
import { furnish } from './amenities.js'
import { replanted } from './park-sites.js'
import { indexSurface } from './surfaces.js'
import { parkIndex } from './relief.js'

// Locally designed sites provide their own fountains, seats and bins.
const furnished = new Set(['B016', 'Q002', 'M010', 'M098', 'M008', 'M089', 'B045'])
export function parkDetail(rows, layers, tx, ty) {
  return (main, near, mid) => {
    courts(near, layers, tx, ty, replanted)
    const points = rows?.filter(
      ([x, z, , , id]) => !furnished.has(id) && parkIndex(x, z) < 0 && !replanted(x, z),
    )
    // Sample before adding the furniture. In particular the bench cannot
    // raise its own back feet or the base of a neighbouring litter basket.
    let surfaces
    function ground(x, z) {
      surfaces ??= [main, near, mid].map((m) => indexSurface(m.pos, m.indices))
      let h = -Infinity
      for (const sample of surfaces) h = sample(x, z, h)
      return h >= -2 && h < -0.5 ? h : null
    }
    playYards(near, layers, tx, ty, (x, z) => parkIndex(x, z) >= 0 || replanted(x, z), ground)
    if (points?.length) furnish(near, points, ground)
  }
}
