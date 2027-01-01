import { readFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { recordBounds, tileRows } from '../src/records.js'

export function recordTiles() {
  const read = (name) => JSON.parse(gunzipSync(readFileSync(`public/records/${name}.gz`)))
  const rows = read('nyc').concat(read('districts')).sort((a, b) => a[0] - b[0])
  return tileRows(rows)
}

// Give the worker a directory, not hundreds of empty files to probe. Dev and
// standalone Node tools continue to read the original snapshots directly.
export function recordAssets() {
  const assets = new Map()
  return {
    name: 'record-tiles',
    apply: 'build',
    config() {
      const slice = recordTiles()
      const { west, east, north, south } = recordBounds
      for (let y = north; y <= south; y++) {
        for (let x = west; x <= east; x++) {
          const rows = slice(x, y)
          if (rows.length) assets.set(`${x},${y}`, gzipSync(JSON.stringify(rows)))
        }
      }
      return { define: { __RECORD_TILES__: JSON.stringify([...assets.keys()]) } }
    },
    buildStart() {
      for (const [key, source] of assets)
        this.emitFile({ type: 'asset', fileName: `records/blocks/${key.replace(',', '-')}.gz`, source })
    },
  }
}
