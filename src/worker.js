import { TILE, ORIGIN } from './geo.js'
import { partition } from './districts.js'
import { buildLayers, decode } from './tiles.js'
import { streetNames } from './wayfinding.js'
import { exteriors } from './exteriors.js'
import { lotUses } from './uses.js'
import { loadRecords } from './records.js'
import { loadTile, bundled } from './data.js'
import { inventory, shellFor, mergeTrees } from './inventory.js'
const parking = inventory('parking'),
  canopy = inventory('trees')

self.onmessage = async ({ data: { x, y, key, base, localOnly } }) => {
  try {
    const local = bundled(14, x, y)
    const [data, match, walls, uses, lots, trees] = await Promise.all([
      loadTile(base, 14, x, y, localOnly),
      loadRecords(base, x, y),
      exteriors(base),
      lotUses(base),
      local ? parking(base, key) : null,
      local && x >= 4824 && x <= 4827 && y >= 6153 && y <= 6157 ? canopy(base, key) : null,
    ])
    const layers = decode(data)
    const batches = buildLayers(layers, x, y, match, walls, uses, { lots, replacement: shellFor(key) })
    batches[0].crowns = mergeTrees(batches[0].crowns, trees)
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
