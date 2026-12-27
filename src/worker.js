import { TILE, ORIGIN } from './geo.js'
import { partition } from './districts.js'
import { buildLayers, decode } from './tiles.js'
import { streetNames } from './wayfinding.js'
import { exteriors } from './exteriors.js'
import { lotUses } from './uses.js'
import { loadRecords } from './records.js'
import { loadTile } from './data.js'

self.onmessage = async ({ data: { x, y, key, base, localOnly } }) => {
  try {
    const [data, match, walls, uses] = await Promise.all([
      loadTile(base, 14, x, y, localOnly),
      loadRecords(base, x, y),
      exteriors(base),
      lotUses(base),
    ])
    const layers = decode(data)
    const batches = buildLayers(layers, x, y, match, walls, uses)
    const names = streetNames(layers, x, y)
    for (const batch of batches) partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
    self.postMessage({ key, batches, names }, [
      names.segments.buffer,
      ...batches.flatMap((b) =>
        Object.values(b)
          .filter(ArrayBuffer.isView)
          .map((a) => a.buffer),
      ),
    ])
  } catch (error) {
    self.postMessage({ key, error: error.message })
  }
}
