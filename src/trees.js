import { surveyed } from './canopy.js'
import { project, clamp } from './geo.js'
import { cityRows } from './address.js'
import { manhattan } from './manhattan-region.js'
import { districtAt } from './district-areas.js'
import { uptown } from './uptown.js'

// The inventory supplies position and trunk diameter, not the shape of the crown.
export async function streetTrees({ lon, lat }, signal, ground = () => 0) {
  const where = `tpstructure='Full' and within_box(location,${lat + 0.0018},${lon - 0.0024},${lat - 0.0018},${lon + 0.0024})`
  const trees = await cityRows('hn5i-inap', 'location,dbh', { $where: where, $limit: 700 }, signal)
  const points = []
  for (const { location, dbh } of trees) {
    if (!location) continue
    const { x, z } = project(...location.coordinates)
    if (surveyed(x, z) || uptown(x, z) || manhattan(x, z) || districtAt(x, z) || ground(x, z) > 0)
      continue // The park survey already supplies canopy here.
    const diameter = clamp(Number(dbh) || 8, 2, 42) * 0.0254
    const r = clamp(1 + diameter * 5.5, 1.4, 4.6)
    points.push({ x, y: -0.68, z, height: 3.28 + r * 3.08 })
  }
  return points
}
