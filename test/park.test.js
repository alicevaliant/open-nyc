import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { geographic, project, places, TILE } from '../src/geo.js'
import { blockRecords } from '../src/records.js'
import { contains } from '../src/block.js'
import { readPark, parkIndex, liftBuildings } from '../src/relief.js'
import { bowPath, features, decode } from '../src/tiles.js'
import * as THREE from 'three'
const load = (path) => readFileSync(new URL('../public/' + path, import.meta.url))
const park = readPark(gunzipSync(load('central-park.gz')))
const stops = places.filter((p) => p.park)
test('survey ground, shore and approach cameras agree at the five park stops', () => {
  assert.equal(stops.length, 5)
  for (const { x, z, view, slug } of stops) {
    assert.ok(view.y > park.ground(view.x, view.z) + 3)
    const type = park.surface[parkIndex(x, z)]
    assert.ok(type)
    if (slug === 'bow-bridge') {
      assert.equal(type, 5)
      assert.equal(park.ground(x, z), park.ground(view.x, view.z))
    }
    if (['great-lawn', 'sheep-meadow'].includes(slug)) {
      assert.equal(type, 3)
      assert.ok(!park.trees.some((t) => Math.hypot(x - t.x, z - t.z) < 45))
    }
  }
  assert.equal(park.ground(0, 0), 0)
  assert.ok(park.ground(stops[4].x, stops[4].z) > park.ground(stops[1].x, stops[1].z) + 10)
})
test('peak estimates land above ground, off water, buildings, roads and paths', () => {
  assert.ok(park.trees.length > 12000)
  for (const { x, y, z, height } of park.trees) {
    assert.ok([1, 2, 3, 4].includes(park.surface[parkIndex(x, z)]))
    assert.equal(y, park.ground(x, z))
    assert.ok(y >= -1 && y < 50 && height >= 4 && height <= 36)
  }
  assert.throws(() => readPark(new Uint8Array(10)), /Invalid park/)
})
test('custom deck replaces just one member of a grouped footbridge feature', () => {
  const layers = decode(gunzipSync(load('harbor/14-4825-6156.gz')))
  const feature = Array.from(features(layers.transportation)).find((f) => f.id === 442255870)
  const lines = feature.loadGeometry()
  assert.ok(lines.length > 1)
  assert.equal(
    lines.filter(([p]) =>
      bowPath(feature.id, (1 + p.x / feature.extent) * TILE, (-4 + p.y / feature.extent) * TILE),
    ).length,
    1,
  )
})
test('raised park roofs move once, keeping low walls planted even when an index is shared', () => {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, -1, 0, 0, 8, 1, 1, 8, 1, 1, -1, 0], 3),
  )
  geo.setIndex([0, 1, 2, 2, 3, 0])
  geo.userData.buildings = [1, 1, 0, 6, 0]
  liftBuildings(geo, () => 22)
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => geo.attributes.position.getY(i)),
    [-1, 30, 30, -1],
  )
})
test('the local atlas finds one Empire State footprint by point and projects it back to WGS84', async (t) => {
  const base = 'http://127.0.0.1:5180/'
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(String(url), base + 'records/nyc.gz')
    return new Response(load('records/nyc.gz'))
  })
  const { x, z } = project(-73.985656, 40.748441)
  const { lat, lon } = geographic(x, z)
  assert.ok(Math.abs(lat - 40.748441) < 1e-8 && Math.abs(lon + 73.985656) < 1e-8)
  const record = await blockRecords(base, x, z)
  assert.deepEqual(
    record.filter((r) => contains([[r.ring]], x, z)).map((r) => r.bin),
    [1015862],
  )
  assert.ok(record.some((r) => r.bin === 1015874))
  assert.equal((await blockRecords(base, 20000, 20000)).length, 0)
})
