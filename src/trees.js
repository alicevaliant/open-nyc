import { surveyed } from './canopy.js'
import { project, clamp } from './geo.js'
import { cityRows } from './address.js'
import { manhattan } from './manhattan-region.js'
import { districtAt } from './district-areas.js'
import { uptown } from './uptown.js'
import { Batch } from './tiles.js'

// The inventory supplies position and trunk diameter, not the shape of the crown.
export async function streetTrees({ lon, lat }, signal, ground = () => 0) {
  const where = `tpstructure='Full' and within_box(location,${lat + 0.0018},${lon - 0.0024},${lat - 0.0018},${lon + 0.0024})`
  const trees = await cityRows(
    'hn5i-inap',
    'location,dbh,objectid',
    { $where: where, $limit: 700 },
    signal,
  )
  const m = new Batch()
  for (const { location, dbh, objectid } of trees) {
    if (!location) continue
    const { x, z } = project(...location.coordinates)
    if (surveyed(x, z) || uptown(x, z) || manhattan(x, z) || districtAt(x, z) || ground(x, z) > 0)
      continue // The park survey already supplies canopy here.
    const diameter = clamp(Number(dbh) || 8, 2, 42) * 0.0254
    const r = clamp(1 + diameter * 5.5, 1.4, 4.6)
    const color = [0x798544, 0x546939, 0x677d4c, 0x707947, 0x566849][objectid % 5]
    let previous = []
    for (const [width, height, light] of [
      [diameter * 0.5, -1, 0.48],
      [diameter * 0.4, 2.6 + r, 0.7],
      [0.8 * r, 2.6 + r * 1.3, 0.53],
      [r, 2.6 + r * 2, 0.78],
      [0.73 * r, 2.6 + r * 2.75, 0.94],
      [0, 2.6 + r * 3.08, 1.13],
    ]) {
      const ring = []
      for (let k = 0; k < 7; k++) {
        const t = (k * 2 * Math.PI) / 7 + Number(objectid)
        const radius = width * (1 + 0.12 * Math.sin(t * 4 + height))
        ring.push(
          m.vertex(
            x + radius * Math.cos(t),
            height,
            z + radius * Math.sin(t),
            width < 1 && width > 0 ? 0x57483e : color,
            light - 0.17 * Math.cos(t),
          ),
        )
      }
      if (previous.length)
        for (let i = 0; i < 7; i++) {
          const j = (i + 1) % 7
          m.quad(previous[i], previous[j], ring[j], ring[i])
        }
      previous = ring
    }
  }
  return m.pack()
}
