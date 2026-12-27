import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Box3, BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { buildTile } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { partition } from '../src/districts.js'
import { districts } from '../src/culling.js'
import { applySelection } from '../src/block.js'
import { liftBuildings } from '../src/relief.js'

const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')), 4824, 6157)
test('spatial sorting preserves every original face and points each BIN at the same indices', () => {
  for (const batch of batches) {
    const { index, buildings, position } = batch
    const old = buildings.slice()
    partition(batch, 0, -3 * TILE)
    const prefix = batch.surfaceEnd
    assert.ok(batch.ranges.includes(prefix))
    assert.ok(batch.ranges.length <= 513)
    const ground = []
    const tri = (indices, k) => indices.slice(k, k + 3).join(',')
    assert.equal(batch.ranges.at(-1), index.length)
    assert.equal(batch.index.BYTES_PER_ELEMENT, position.length / 3 <= 65535 ? 2 : 4)
    let cursor = 0,
      prev = 0
    for (let i = 0; i < old.length; i += 5) {
      assert.equal(old[i + 4], buildings[i + 4])
      for (let j = prev; j < old[i + 2]; j += 3) ground.push(tri(index, j))
      assert.ok(buildings[i + 2] >= prefix)
      assert.equal(old[i + 3] - old[i + 2], buildings[i + 3] - buildings[i + 2])
      for (let k = 0; k < old[i + 3] - old[i + 2]; k++)
        assert.equal(index[old[i + 2] + k], batch.index[buildings[i + 2] + k])
      prev = old[i + 3]
    }
    for (let j = prev; j < index.length; j += 3) ground.push(tri(index, j))
    const sorted = []
    for (; cursor < prefix; cursor += 3) sorted.push(tri(batch.index, cursor))
    assert.deepEqual(sorted.sort(), ground.sort())
  }
})

test('draw groups merge and recover after a height edit or survey replacement, never clipping crossing walls', () => {
  const geo = new BufferGeometry(),
    obj = new Mesh(geo)
  const coord = [
    0, 0, 0, 0, 0, 1, 1, 0, 0, 5, 1, 0, 5, 1, 1, 21, 1, 1, 4000, 1, 1, 4001, 1, 0, 4000, 1, 0,
  ]
  geo.setAttribute('position', new BufferAttribute(new Float32Array(coord), 3))
  geo.setAttribute('detail', new BufferAttribute(new Float32Array(coord.length), 3))
  geo.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8])
  geo.userData.buildings = [5, 0, 3, 6, 1000001, 4000, 1, 6, 9, 1000002]
  districts(obj, [3, 6, 9])
  const draw = (x, y, z) => {
    const pos = new Vector3(x, y, z)
    const region = new Box3(pos.clone().addScalar(-0.5), pos.clone().addScalar(0.5))
    obj.userData.cull(region, pos)
    return geo.groups.map((g) => [g.start, g.count])
  }
  assert.deepEqual(draw(21, 1, 1), [[0, 6]])
  assert.deepEqual(draw(4000, 1, 0), [
    [0, 3],
    [6, 3],
  ])
  assert.deepEqual(draw(0, 1, 1), [[0, 3]])
  const original = geo.index.array.slice()
  applySelection(geo, { x: 5, z: 0 }, new Map([[1000001, {}]]))
  liftBuildings(geo, () => 14)
  assert.deepEqual(draw(21, 15, 1), [[0, 6]])
  applySelection(geo, null)
  assert.deepEqual(geo.index.array, original)
  assert.deepEqual(draw(21, 1, 1), [[0, 3]])
  obj.userData.cull({ intersectsBox: () => true }, new Vector3())
  assert.deepEqual(
    geo.groups.map((g) => g.count),
    [9], // Even the farthest visible buildings are clear, not hidden by fog.
  )
  obj.userData.cull({ intersectsBox: () => true }, new Vector3(2000, 0, 0))
  assert.deepEqual(
    geo.groups.map((g) => g.count),
    [9],
  )
})
