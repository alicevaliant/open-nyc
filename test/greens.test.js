import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import earcut from 'earcut'
import { TILE, project } from '../src/geo.js'
import { greenery, surface } from '../src/greens.js'
import { parkIndex } from '../src/relief.js'
import { buildTile } from '../src/tiles.js'

function local(x, y) {
  const bytes = readFileSync(new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url))
  return buildTile(gunzipSync(bytes), x, y)
}

function rect(x, z, w, d) {
  return [x, z, x + w, z, x + w, z + d, x, z + d]
}

test('canopy respects holes, water, paths, sports fields and roofs, independent of order', () => {
  const tile = greenery(0, 0, 17)
  const lake = rect(200, 0, 50, 400)
  tile.triangles(lake, earcut(lake))
  const park = rect(0, 0, 400, 400).concat(rect(50, 50, 80, 80))
  const lawn = surface('landcover', { class: 'grass', subclass: 'park' })
  tile.triangles(park, earcut(park, [4]), lawn.cover, lawn.y)
  const field = rect(250, 0, 150, 100)
  tile.triangles(field, earcut(field), surface('landuse', { class: 'pitch' }).cover)
  const building = rect(0, 300, 400, 100)
  tile.triangles(building, earcut(building))
  tile.road(0, 150, 400, 150, 4)
  const c = tile.crowns()
  assert.ok(c.length > 4 * 300)
  for (let i = 0; i < c.length; i += 4) {
    const [x, y, z, h] = c.subarray(i, i + 4)
    assert.ok(x >= 0 && x < 400 && z >= 0 && z < 300)
    assert.ok(x < 200 || x > 250)
    assert.ok(x < 250 || z > 100)
    assert.ok(x < 50 || x > 130 || z < 50 || z > 130)
    assert.ok(Math.abs(z - 150) > 3)
    assert.equal(y, Math.fround(lawn.y))
    assert.ok(h > 5 && h < 30)
  }
})

test('dense wood has a deterministic, tile-owned, bounded sample across both ends', () => {
  function fill() {
    const tile = greenery(0, 0, 42)
    const woods = rect(-64, -64, TILE + 128, TILE + 128)
    const style = surface('landcover', { class: 'wood' })
    tile.triangles(woods, earcut(woods), style.cover, style.y)
    return tile.crowns()
  }
  const c = fill()
  assert.deepEqual(c, fill())
  assert.equal(c.length, 1500 * 4)
  assert.ok(c.every((v, i) => i % 2 || (v >= 0 && v < TILE)))
  const zs = c.filter((_, i) => i % 4 === 2)
  assert.ok(Math.min(...zs) < TILE / 10 && Math.max(...zs) > TILE * 0.9)
})

test('Battery lawns and paths use distinct materials and only the main batch carries crowns', () => {
  const [main, near, mid] = local(4823, 6160)
  assert.ok(main.crowns instanceof Float32Array)
  assert.equal(near.crowns, undefined)
  assert.equal(mid.crowns, undefined)
  assert.ok(main.detail.some((v, i) => i % 3 === 2 && v === 8))
  assert.ok(near.detail.some((v, i) => i % 3 === 2 && v === -8))
  assert.ok(mid.detail.some((v, i) => i % 3 === 2 && v === 4))
  const { x, z } = project(-74.0169, 40.703)
  const c = main.crowns
  const battery = c.filter((v, i) => i % 4 === 0 && Math.hypot(v - x, c[i + 2] - z) < 170)
  assert.ok(battery.length > 30)
})

test('Central Park keeps its survey canopy, with estimated crowns only outside', () => {
  const [{ crowns }] = local(4825, 6156)
  assert.ok(crowns.length > 0)
  for (let i = 0; i < crowns.length; i += 4) assert.equal(parkIndex(crowns[i], crowns[i + 2]), -1)
})

test('park tiles separate sealed walks, earth and paved plazas from the lawn/photo shader', () => {
  const kinds = new Set()
  for (const y of [6155, 6156, 6158]) {
    const [, near] = local(4825, y)
    for (let i = 2; i < near.detail.length; i += 3) {
      const k = near.detail[i]
      if (k <= -8) {
        kinds.add(k)
        assert.equal(near.detail[i - 1], 1)
      }
    }
  }
  assert.deepEqual(kinds, new Set([-8, -9, -10]))
})
