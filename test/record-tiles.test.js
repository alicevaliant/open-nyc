import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { decode, features } from '../src/tiles.js'
import keys from '../src/local-tiles.json' with { type: 'json' }
import { loadRecords, tileRows } from '../src/records.js'
import { recordTiles } from '../scripts/record-tiles.js'

const buildings = (key) =>
  decode(gunzipSync(readFileSync(`public/harbor/14-${key.replace(',', '-')}.gz`))).building

test('all bundled buildings fit the record slice including the gutter', () => {
  for (const key of keys) {
    for (const feature of features(buildings(key))) {
      const [l, t, r, b] = feature.bbox()
      assert.equal(feature.extent, 4096)
      assert.ok(l >= -64 && t >= -64 && r <= 4160 && b <= 4160, key)
    }
  }
})

test('a long footprint survives on both sides of a tile without expanding its source', () => {
  const row = [1000001, 0, 0, 0, 0, '', '', -64, 0, 4224, 0, 0, 100, -4224, 0]
  const slice = tileRows([row])
  for (const x of [4823, 4824, 4825]) assert.deepEqual(slice(x, 6160), [row])
  assert.deepEqual(slice(4826, 6160), [])
  assert.equal(row[9], 4224)
})

test('Duffy loads just its slice; a missing slice recovers identical matches from the city', async (t) => {
  const base = 'https://example.org/app/'
  const key = '4824,6157'
  const directory = new Set([key])
  const bytes = gzipSync(JSON.stringify(recordTiles()(4824, 6157)))
  assert.ok(bytes.length < 200_000)
  const paths = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = url.href.slice(base.length)
    paths.push(path)
    if (path.startsWith('records/blocks/'))
      return paths.length === 1 ? new Response(bytes) : new Response(null, { status: 404 })
    return new Response(readFileSync(`public/${path}`))
  })
  const first = await loadRecords(base, 4824, 6157, directory)
  assert.deepEqual(paths, ['records/blocks/4824-6157.gz'])
  const fallback = await loadRecords(base, 4824, 6157, directory)
  assert.deepEqual(paths.slice(2).sort(), ['records/districts.gz', 'records/nyc.gz'])
  let matches = 0
  for (const f of features(buildings(key))) {
    for (const rings of classifyRings(f.loadGeometry())) {
      const expected = fallback(f, rings)
      assert.deepEqual(first(f, rings), expected)
      if (expected) matches++
    }
  }
  assert.ok(matches > 1000)
})
