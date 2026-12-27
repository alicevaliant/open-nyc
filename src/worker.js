import { TILE, ORIGIN } from './geo.js'
import { partition } from './districts.js'
import { buildTile } from './tiles.js'
import { loadRecords } from './records.js'
import { loadTile } from './data.js'

self.onmessage = async ({ data: { x, y, key, base, localOnly } }) => {
  try {
    const [data, match] = await Promise.all([
      loadTile(base, 14, x, y, localOnly),
      loadRecords(base, x, y),
    ])
    const batches = buildTile(data, x, y, match)
    for (const batch of batches) partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
    self.postMessage(
      { key, batches },
      batches.flatMap((b) => Object.values(b).map((a) => a.buffer)),
    )
  } catch (error) {
    self.postMessage({ key, error: error.message })
  }
}
