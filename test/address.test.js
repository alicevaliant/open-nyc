import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { localRoute, result, frameAddress, orbit, streetName } from '../src/address.js'
import { coverage, imageURL } from '../src/aerial.js'
import { project } from '../src/geo.js'
import { loadTile } from '../src/data.js'
import { localRecord } from '../src/records.js'
import { applySelection, compatible } from '../src/block.js'

const link = '#lat=40.748441&lon=-73.985656'
test('deep links use decimal WGS84 latitude then longitude, never pass unrelated fields to the viewer', () => {
  const r = localRoute(link + '&id=not-used&highlight=0')
  assert.equal(r.highlight, false)
  assert.equal(r.id, undefined)
  assert.equal(r.x, project(-73.985656, 40.748441).x)
  assert.equal(localRoute(link).highlight, true)
  assert.equal(localRoute(''), null)
  assert.equal(localRoute('#lat=40.6811&lon=-73.9051').error, undefined)
  assert.equal(localRoute('#lat=40.6811&lon=-73.8751').error, undefined)
  for (const hash of [
    '#lat=40',
    '#lon=12',
    link + '&lat=40.71',
    '#lat=-73.985656&lon=40.748441',
    '#lat=40.6811&lon=-73.60',
  ])
    assert.ok(localRoute(hash).error)
})

test('coordinate lookup uses a local footprint, missing coverage cannot trigger external tile fallback', async (t) => {
  const base = 'http://127.0.0.1:5180/'
  const requests = t.mock.method(globalThis, 'fetch', async (url) => {
    const path = url.href.slice(base.length)
    assert.ok(url.href.startsWith(base) && ['records/nyc.gz', 'records/districts.gz'].includes(path))
    return new Response(readFileSync(new URL('../public/' + path, import.meta.url)))
  })
  const r = await localRecord(base, -73.985656, 40.748441)
  assert.equal(r.bin, 1015862)
  await assert.rejects(loadTile(base, 14, 4838, 6157, true), /Outside local map/)
  assert.equal(requests.mock.callCount(), 2)
})

test('GeoSearch is GeoJSON lon/lat, keeps borough and BIN and formats NYC ordinals', () => {
  const r = result({
    geometry: { coordinates: [-73.985656, 40.748441] },
    properties: { name: '350 5 AVENUE', borough: 'Manhattan', addendum: { pad: { bin: '1015862' } } },
  })
  assert.equal(r.bin, 1015862)
  assert.equal(
    result({
      geometry: { coordinates: [-73.985656, 40.748441] },
      properties: { addendum: { pad: { bin: '1000000' } } },
    }).bin,
    0,
  )
  assert.equal(r.borough, 'Manhattan')
  assert.equal(r.address, '350 5th Avenue')
  assert.equal(r.x, localRoute(link).x)
  assert.equal(streetName('12-01 113 STREET'), '12-01 113th Street')
})

test('orbit turns keep the same building in the center at all elevations', () => {
  const f = { ...localRoute(link), height: 64 }
  for (const p of [frameAddress(f), orbit(f, -0.6, 0.4, 80), orbit(f, 2, 1.5, 300)]) {
    const ground = (p.y - 0.48 * f.height) / Math.tan(p.pitch)
    assert.ok(Math.abs(p.x + ground * Math.sin(p.yaw) - f.x) < 1e-6)
    assert.ok(Math.abs(p.z - ground * Math.cos(p.yaw) - f.z) < 1e-6)
  }
})

test('photo tiles use row before column and the address fits in the bounded texture set', () => {
  assert.match(imageURL({ level: 14, x: -1, y: 0 }), /tile\/14\/6160\/4823$/)
  const tiles = coverage(frameAddress(localRoute(link)), 43, 1.6, 950)
  assert.ok(tiles.length <= 78 && tiles.some((t) => t.level >= 18))
})

test('survey suppression and highlight both undo exactly when another address is chosen', () => {
  const g = new THREE.BufferGeometry()
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6])
  const index = g.index
  g.userData.buildings = [10, 10, 0, 6, 1000001, 20, 20, 6, 9, 1000002]
  const detail = new THREE.BufferAttribute(new Float32Array(7 * 3).fill(2), 3)
  g.setAttribute('detail', detail)
  const f = { x: 10, z: 10, highlight: true, bin: 1000001 }
  applySelection(g, f, null)
  assert.equal(detail.getZ(0), 12)
  assert.equal(detail.getZ(5), 2)
  applySelection(g, f, new Map([[1000001, {}]]))
  assert.equal(g.index, index)
  assert.equal(index.version, 1)
  assert.deepEqual(Array.from(g.index.array), [0, 0, 0, 0, 0, 0, 4, 5, 6])
  applySelection(g, null, null)
  assert.equal(g.index, index)
  assert.equal(index.version, 2)
  assert.deepEqual(Array.from(g.index.array), [0, 1, 2, 0, 2, 3, 4, 5, 6])
  assert.ok(detail.array.every((v) => v === 2))
})

test('a 2014 scene cannot replace a later building or one with a mismatched roof height', () => {
  assert.equal(compatible({ construction_year: 2018, height_roof: 40 }, { height: 12 }), false)
  assert.equal(compatible({ construction_year: 1900, height_roof: 400 }, { height: 12 }), false)
})
