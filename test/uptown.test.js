import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { ORIGIN, TILE } from '../src/geo.js'
import { mergeTrees, shellFor } from '../src/inventory.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { buildLayers, decode } from '../src/tiles.js'
import { partition } from '../src/districts.js'
import { bindBays, layout } from '../src/road-layout.js'
import { metsteps } from '../src/metsteps.js'
import { walkSurface } from '../src/blocks.js'
import { parkPoint } from '../src/relief.js'
import { stride } from '../src/walk.js'

const load = (path) => gunzipSync(readFileSync(new URL(`../public/${path}.gz`, import.meta.url)))
const { cells } = footprintIndex(JSON.parse(load('records/nyc')))
function tile(x, y, options) {
  const layers = decode(load(`harbor/14-${x}-${y}`))
  const batches = buildLayers(layers, x, y, tileMatcher(cells, x, y), null, null, options)
  for (const batch of batches) partition(batch, (x - ORIGIN[0]) * TILE, (y - ORIGIN[1]) * TILE)
  return batches
}

// Compare registry ranges after the same index permutation used by the worker.
for (const [x, y, bin] of [
  [4826, 6155, 1046946],
  [4825, 6154, 1082706],
]) {
  test(`Sculpted shell keeps BIN ${bin} selectable without replacing adjacent polygons`, () => {
    const original = tile(x, y),
      changed = tile(x, y, { replacement: shellFor(`${x},${y}`) })
    let replacements = 0
    for (const [k, layer] of changed.entries()) {
      const a = original[k].buildings,
        b = layer.buildings
      assert.equal(a.length, b.length)
      for (let i = 0; i < b.length; i += 5) {
        assert.equal(a[i + 4], b[i + 4])
        const size = b[i + 3] - b[i + 2]
        if (size === a[i + 3] - a[i + 2]) continue
        replacements++
        assert.equal(b[i + 4], bin)
        assert.ok(size > 30000)
        assert.ok(
          layer.index.subarray(b[i + 2], b[i + 3]).every((v) => 3 * v + 2 < layer.position.length),
        )
      }
    }
    assert.equal(replacements, 1)
  })
}

test('Columbus lots transfer occupied bays to the nearby street renderer', () => {
  const lots = JSON.parse(load('records/parking'))['4825,6155']
  const [{ roads, bays }] = tile(4825, 6155, { lots })
  assert.ok(bays instanceof Float32Array && bays.length > 0)
  bindBays(roads, bays)
  const { items } = layout([roads], { x: 3236, z: -8933 })
  const parked = items.filter((item) => item.bay)
  assert.ok(parked.length > 5 && parked.length <= 56)
})

test('Mapped trees replace nearby guesses but leave distant parkland in place', () => {
  const crowns = new Float32Array([0, 0, 2, 7, 31, 0, 3, 12])
  assert.equal(mergeTrees(crowns, undefined), crowns)
  assert.deepEqual([...mergeTrees(crowns, [[1, -1, 1, 9]])], [1, -1, 1, 9, 31, 0, 3, 12])
})

test('Walking collision retains the upper half of the Met stairs under the vault', () => {
  const sample = walkSurface('metsteps', metsteps())
  const start = parkPoint(854, 1862.5),
    end = parkPoint(832, 1862.5)
  const walker = { ...start, y: 1.02, yaw: Math.atan2(end.x - start.x, start.z - end.z) }
  for (let i = 0; i < 44; i++) stride(walker, sample, 1, 0, 0.5)
  assert.ok(Math.hypot(walker.x - end.x, walker.z - end.z) < 0.01)
  assert.ok(Math.abs(walker.y - 5.44) < 0.01)
})
