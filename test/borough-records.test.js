import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { classifyRings, VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import keys from '../src/bin-tiles.json' with { type: 'json' }
import { boroughRecords } from '../src/borough-records.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'
import { blockRecords, buildingRecord, loadRecords, localRecord } from '../src/records.js'

// Synthetic 40-unit squares on the seam between two Staten Island tiles.
const x = (4820 - ORIGIN[0]) * TILE
const z = (6164 - ORIGIN[1] + 0.5) * TILE
function square(bin, offset = 0) {
  const u = (4820 - ORIGIN[0]) * 4096 - 20 + offset
  const v = (6164 - ORIGIN[1]) * 4096 + 2048 - 20
  return [bin, 0, 1950, 124, 3, null, null, u, v, 40, 0, 0, 40, -40, 0]
}
function feature(offset = 0) {
  const corners = [
    [-20, -20],
    [20, -20],
    [20, 20],
    [-20, 20],
    [-20, -20],
  ]
  const ring = corners.map(([dx, dy]) => ({ x: 4096 + dx + offset, y: 2048 + dy }))
  return { extent: 4096, loadGeometry: () => [ring] }
}
const response = (rows) => new Response(gzipSync(JSON.stringify(rows)))
const west = 'records/bins/4819-6164.gz'
const east = 'records/bins/4820-6164.gz'

test('one read per shard across concurrent lookups; the atlas emits a seam BIN once', async (t) => {
  const base = 'https://local.test/subpath/'
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    paths.push(url.href)
    if (url.href === base + west || url.href === base + east)
      return response([square(5000001), square(5000002, -100)])
    return response(url.href === base + 'records/districts.gz' ? [square(5000003, -100)] : [])
  })
  const p = geographic(x - 1, z)
  const [match, point, atlas] = await Promise.all([
    loadRecords(base, 4819, 6164),
    localRecord(base, p.lon, p.lat),
    blockRecords(base, x, z),
  ])
  assert.equal(match(feature()).bin, 5000001)
  assert.equal(point.height, 12.4)
  assert.deepEqual(await buildingRecord(base, 5000001), point)
  assert.deepEqual(
    atlas.filter((row) => row.bin === 5000001).map((row) => row.ring.length),
    [4],
  )
  const q = geographic(x - (100 * TILE) / 4096, z)
  assert.equal((await localRecord(base, q.lon, q.lat)).bin, 5000003)
  assert.equal(match(feature(-100)).bin, 5000003)
  const expected = ['records/nyc.gz', 'records/districts.gz', west, east]
  assert.deepEqual(paths.sort(), expected.map((path) => base + path).sort())
})

test('overlapping outlines in one shard remain ambiguous at a point and across a wall', async (t) => {
  const base = 'https://local.test/ambiguous/'
  t.mock.method(globalThis, 'fetch', async (url) =>
    response(url.href === base + west ? [square(5000001), square(5000002)] : []),
  )
  const p = geographic(x - 1, z)
  assert.equal(await localRecord(base, p.lon, p.lat), null)
  assert.equal((await loadRecords(base, 4819, 6164))(feature()), null)
})

test('a cold wall tap loads only local shards and never scans the city by BIN', async (t) => {
  const base = 'https://local.test/wall/'
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    paths.push(url.href)
    if (url.href === base + west) return response([square(5000001, -100)])
    return new Response(null, { status: 404 })
  })
  assert.equal(await buildingRecord(base, 5000000, { x, z }), null)
  assert.deepEqual(await blockRecords(base, x, z, Infinity), [])
  assert.equal(paths.length, 0)
  assert.equal(await buildingRecord(base, 5000001), null)
  assert.equal(paths.length, 2)
  const row = await buildingRecord(base, 5000001, { x: x - 45, z })
  assert.equal(row.height, 12.4)
  assert.deepEqual(paths.slice(2), [base + west])
})

test('a broken shard preserves the primary matcher and is retried on the next visit', async (t) => {
  const base = 'https://local.test/retry/'
  let attempts = 0
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.href === base + west) {
      attempts++
      return attempts === 1 ? new Response('broken') : response([square(5000001)])
    }
    return response(url.href === base + 'records/nyc.gz' ? [square(5000002, -100)] : [])
  })
  const match = await loadRecords(base, 4819, 6164)
  assert.equal(match(feature(-100)).bin, 5000002)
  assert.equal(match(feature()), null)
  assert.equal((await loadRecords(base, 4819, 6164))(feature()).bin, 5000001)
  assert.equal(attempts, 2)
})

test('queued reads coalesce; a recently revisited shard survives LRU eviction', async () => {
  const tiles = keys.slice(0, 9).map((key) => key.split(',').map(Number))
  let calls = 0
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  const cache = boroughRecords(async () => {
    calls++
    await gate
    return { rows: [] }
  })
  assert.equal(cache.tile(0, 0), null)
  const first = tiles.slice(0, 8).map((tile) => cache.tile(...tile))
  assert.equal(cache.tile(...tiles[7]), first[7])
  assert.equal(calls, 4)
  release()
  await Promise.all(first)
  await cache.tile(...tiles[0])
  await cache.tile(...tiles[8])
  await cache.tile(...tiles[0])
  assert.equal(calls, 9)
  await cache.tile(...tiles[1])
  assert.equal(calls, 10)
})

test('bundled Staten Island polygons match real supplemental BINs offline', async (t) => {
  const base = 'https://local.test/actual/'
  const read = (name) => readFileSync(new URL('../public/' + name, import.meta.url))
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    paths.push(url.href)
    return new Response(read(url.href.slice(base.length)))
  })
  const bins = new Set(JSON.parse(gunzipSync(read(west))).map(([bin]) => bin))
  const match = await loadRecords(base, 4819, 6164)
  const tile = new VectorTile(new Pbf(gunzipSync(read('harbor/14-4819-6164.gz'))))
  const layer = tile.layers.building
  const found = new Set()
  for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i)
    for (const rings of classifyRings(f.loadGeometry())) {
      const row = match(f, rings)
      if (bins.has(row?.bin)) found.add(row.bin)
    }
  }
  assert.ok(found.size > 100)
  const expected = [west, 'records/districts.gz', 'records/nyc.gz']
  assert.deepEqual(
    paths.sort(),
    expected.map((path) => base + path),
  )
})
