import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { VectorTile, classifyRings } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { loadRecords, buildingRecord, localRecord } from '../src/records.js'

function buildings(x, y) {
  const file = new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url)
  const layer = new VectorTile(new Pbf(gunzipSync(readFileSync(file)))).layers.building
  const features = Array.from({ length: layer.length }, (_, i) => layer.feature(i))
  return (id) => features.find((f) => f.id === id)
}

test('shared local extracts match Manhattan and Brooklyn polygons, not just OSM feature IDs', async (t) => {
  const base = 'https://example.org/app/'
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    const path = url.href.slice(base.length)
    assert.ok(
      url.href.startsWith(base) &&
        [
          'records/nyc.gz',
          'records/districts.gz',
          'records/bins/4824-6161.gz',
          'records/bins/4828-6160.gz',
        ].includes(path),
    )
    return new Response(readFileSync(new URL('../public/' + path, import.meta.url)))
  })
  const [mn, bk] = await Promise.all([loadRecords(base, 4823, 6160), loadRecords(base, 4824, 6161)])
  assert.equal((await buildingRecord(base, 4083323))?.bin, 4083323)
  assert.equal((await localRecord(base, -73.90315928114131, 40.70407272757143))?.bin, 4083323)
  assert.equal(fetch.mock.callCount(), 4)
  const downtown = buildings(4823, 6160)
  const wtc = mn(downtown(2410292472))
  assert.equal(wtc.bin, 1088469)
  assert.equal(wtc.height, 429.3) // NYC roof height, not OSM spire height
  assert.equal(wtc.address, '1 WORLD TRADE CENTER')
  const wall = mn(downtown(2775551742))
  assert.equal(wall.address, '40 WALL ST')
  assert.equal(wall.year, 1930)
  assert.equal(wall.floors, 63)
  const tower = bk(buildings(4824, 6161)(10394031832))
  assert.equal(tower.bin, 3000370)
  assert.equal(tower.bbl, 3001497503)
  assert.equal(tower.year, 2022)
  assert.equal(tower.floors, 74)

  const pair = downtown(3727038410)
  assert.equal(mn(pair), null)
  const polygons = classifyRings(pair.loadGeometry())
  assert.deepEqual(
    polygons.map((rings) => mn(pair, rings).bin),
    [1089985, 1089984],
  )
})

test('uncovered and missing data yield a null matcher without blocking tile builds', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }))
  const base = 'https://example.org/missing/'
  const outside = await loadRecords(base, 4900, 6175)
  assert.equal(outside({}), null)
  assert.equal(fetch.mock.callCount(), 0)
  const missing = await loadRecords(base, 4824, 6161)
  assert.equal(missing({}), null)
  assert.equal(fetch.mock.callCount(), 3)
})
