import { Batch } from './tiles.js'
import { rowFrame } from './row-frame.js'
import { rowLane } from './row-lane.js'
import { rowIron } from './row-iron.js'

// Midpoints of the two pairs of outer street corners, not the offset
// traffic centerline. Walk collision and pools of lamplight use this mesh.
export function sylvan() {
  const m = new Batch()
  const f = rowFrame(m, [11967, -29759], [12089.5, -29690.5])
  rowLane(f)
  rowIron(f)
  return m.pack()
}
