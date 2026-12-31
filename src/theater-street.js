import earcut from 'earcut'
import { TILE } from './geo.js'
import { footing } from './grade.js'

// Shubert Alley, from West 44th to West 45th. The two street photographs
// (surveys 1080842 and 1080841) show paved mouths, not a measured finish.
// Follow the map walls in the survey grid. At the east recess, clip the
// edge of 2586461472 at the projecting wedge of 2586461540.
const walk = [
  [3111.59, -10818.47],
  // Tuck the paving below the diagonal of the fitted Shubert doorway.
  [3109.6, -10823],
  [3116, -10823],
  [3122.2, -10826],
  [3153, -10882],
  // Booth's fitted wall steps back from its map line. Underlap the
  // return by 30 cm so both the extrusion and the study meet the walk.
  [3152.4, -10882.33],
  [3180.4, -10933.33],
  [3200, -10918],
  [3188, -10896],
  [3193, -10893],
  [3181, -10900],
  [3189.4754, -10886.7341],
  [3148, -10813],
  [3142, -10816],
  [3137, -10807],
  [3135.84, -10804.92],
]

export function shubertAlley(m, line, paving) {
  const [a, b] = line
  if (line.length !== 2 || a.x !== 3116 || a.y !== 1493 || b.x !== 3202 || b.y !== 1339) return

  // Keep the ordinary path under the walk and across both streets. Tuck
  // the ends under the -0.68 sidewalks, clear of the lower facade aprons.
  const start = m.pos.length / 3
  const scale = TILE / 4096
  for (const [x, z] of walk) m.vertex(x * scale, -0.7, z * scale, paving.color, 1, paving.kind)
  for (const i of earcut(walk.flat())) m.indices.push(start + i)
  // Close the ends when the near-street layer is out of range. The
  // building walls already enclose the long sides.
  for (const i of [0, 6, 14, 15]) {
    const j = (i + 1) % walk.length
    const base = (k) => m.vertex(walk[k][0] * scale, footing, walk[k][1] * scale, 0x91897c)
    m.quad(start + i, start + j, base(j), base(i))
  }
}
