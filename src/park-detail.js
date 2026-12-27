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
    if (!points?.length) return
    // Sample before adding the furniture. In particular the bench cannot
    // raise its own back feet or the base of a neighbouring litter basket.
    const surfaces = [main, near, mid].map((m) => indexSurface(m.pos, m.indices))
    furnish(near, points, (x, z) => {
      let h = -Infinity
      for (const sample of surfaces) h = sample(x, z, h)
      return h >= -2 && h < -0.5 ? h : null
    })
  }
}
