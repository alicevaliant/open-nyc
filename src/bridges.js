import { brooklynBridge } from './brooklyn-bridge.js'
import { manhattanBridge } from './manhattan-bridge.js'
import { williamsburgBridge } from './williamsburg-bridge.js'
import { queensboroBridge } from './queensboro-bridge.js'
import { Batch } from './tiles.js'

// Independent bounds: a camera in Midtown should not submit every truss and
// cable in the harbor. Keep the same surfaces for the glider and walker.
export function crossings() {
  return [brooklynBridge, manhattanBridge, williamsburgBridge, queensboroBridge].map((build) => {
    const batch = new Batch()
    build(batch)
    return batch.pack()
  })
}
