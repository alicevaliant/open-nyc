import { prepareStudies, studiesFor, studyNotes } from './study.js'
import { tileTrees } from './canopy.js'
import { TILE, ORIGIN } from './geo.js'
import { parkDetail } from './park-detail.js'
import { partition } from './districts.js'
import { buildLayers, decode } from './tiles.js'
import { streetNames } from './wayfinding.js'
import { exteriors } from './exteriors.js'
import { lotUses } from './uses.js'
import { loadRecords } from './records.js'
import { loadTile, bundled } from './data.js'
import { inventory, shellFor, mergeTrees, outsidePlaza } from './inventory.js'
const directory = typeof __RECORD_TILES__ === 'undefined' ? null : new Set(__RECORD_TILES__)
const amenities = inventory('amenities')
const parking = inventory('parking'),
  canopy = inventory('trees'),
  south = inventory('southern-trees'),
  districts = inventory('district-trees')

self.onmessage = async ({ data: { x, y, key, base, localOnly, studyBin }, ports }) => {
  if (studyBin) {
    try {
      await prepareStudies(studyBin)
      ports[0].postMessage(studyNotes(studyBin))
    } catch {
      ports[0].postMessage(null)
    } finally {
      ports[0].close()
    }
    return
  }
  try {
    const local = bundled(14, x, y)
    const [data, records, walls, uses, lots, trees, southern, additional, fixtures, cityTrees, complete] =
      await Promise.all([
        loadTile(base, 14, x, y, localOnly),
        loadRecords(base, x, y, directory),
        exteriors(base),
        lotUses(base),
        local ? parking(base, key) : null,
        local && x >= 4824 && x <= 4827 && y >= 6153 && y <= 6157 ? canopy(base, key) : null,
        local && x >= 4823 && x <= 4826 && y >= 6156 && y <= 6160 ? south(base, key) : null,
        local && x >= 4825 && x <= 4829 && y >= 6152 && y <= 6162 ? districts(base, key) : null,
        amenities(base, key),
        local ? tileTrees(base, key) : null,
        prepareStudies(key),
      ])
    const layers = decode(data)
    // Bundled geometry is checked offline. A new remote extract may have
    // wider buffers; don't silently lose matches beyond the local slice.
    let match = records
    if (directory && !local && layers.building) {
      for (let i = 0; i < layers.building.length; i++) {
        const feature = layers.building.feature(i)
        const [l, t, r, b] = feature.bbox()
        const pad = feature.extent / 64
        if (l < -pad || t < -pad || r > feature.extent + pad || b > feature.extent + pad) {
          match = await loadRecords(base, x, y)
          break
        }
      }
    }
    const batches = buildLayers(layers, x, y, match, walls, uses, {
      lots,
      replacement: shellFor(key),
      study: studiesFor(key),
      gardens: parkDetail(fixtures, layers, x, y),
    })
    batches[0].crowns = mergeTrees(
      batches[0].crowns,
      [trees, southern, additional, cityTrees].filter(Boolean).flat(),
    )
    if (key === '4823,6160') batches[0].crowns = outsidePlaza(batches[0].crowns)
    const names = streetNames(layers, x, y)
    for (const batch of batches) partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
    self.postMessage({ key, batches, names, studiesMissing: !complete }, [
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
