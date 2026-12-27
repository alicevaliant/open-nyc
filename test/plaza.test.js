import test from 'node:test'
import assert from 'node:assert/strict'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { poolCenters, poolHalf, poolCos, poolSin } from '../src/memorial.js'
import { plaza } from '../src/plaza.js'
import site from '../src/plaza.json' with { type: 'json' }

const mesh = plaza()
const top = indexSurface(mesh.position, mesh.index)
const floor = walkSurface('plaza', mesh)

test('memorial landscape is a deterministic local batch within budget', () => {
  const { position, index, tint, detail } = mesh
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 < 32000)
  for (const i of index) {
    const x = position[i * 3],
      y = position[i * 3 + 1],
      z = position[i * 3 + 2]
    assert.ok(x > -875 && x < -688 && z > 124 && z < 411 && y > -0.72 && y < 15)
  }
  assert.deepEqual(plaza(), mesh)
})

test('both rotated openings are unobstructed and paving runs up to the parapets', () => {
  for (const [x, z] of poolCenters) {
    const sample = (u, v) => top(x + u * poolCos - v * poolSin, z + v * poolCos + u * poolSin)
    for (const u of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) {
      for (const v of [-1, -0.5, 0, 0.5, 1]) {
        assert.equal(sample(u * (poolHalf - 0.01), v * (poolHalf - 0.01)), -Infinity)
        if (Math.max(Math.abs(u), Math.abs(v)) === 1)
          assert.ok(Math.abs(sample(u * (poolHalf + 0.01), v * (poolHalf + 0.01)) + 0.715) < 0.001)
      }
    }
  }
})

test('mapped trees have canopies above walking height, seating and service sites are solid', () => {
  assert.ok(site.oaks.length >= 400)
  assert.ok(Math.hypot(site.pear[0] + 814.16, site.pear[1] - 304.37) < 0.1)
  assert.ok(top(...site.pear) > 6 && floor(...site.pear) < 0)
  assert.equal(mesh.trees.length, site.oaks.length)
  for (const [i, p] of site.oaks.entries()) {
    const { x, y, z, height } = mesh.trees[i]
    assert.deepEqual([x, z], p)
    assert.equal(y, -0.715)
    assert.ok(y + height > 6 && y + height < 15)
    assert.ok(floor(...p) < 0)
  }
  assert.ok(site.benches.length >= 50)
  for (const p of site.benches) assert.ok(floor(...p) > -0.32)
  assert.ok(floor(-845, 236) > 1 && floor(-853, 280) > 1)
})

test('the Glade walk stays open between the two groups of rising stones', () => {
  // Start at the southwest end, walk NNE along the clearing.
  const at = (x, d) => floor(-837.71 + 0.94 * x + 0.36 * d, 310.62 + 0.36 * x - 0.94 * d)
  for (let d = 1; d < 35; d++) assert.ok(at(0, d) > -0.72 && at(0, d) < -0.46)
  for (const side of [-1, 1]) {
    let stones = 0,
      rising = false
    for (let d = 1; d < 35; d += 0.1) {
      const high = at(side * 2.9, d) > 0
      if (high && !rising) stones++
      rising = high
    }
    assert.equal(stones, 3)
  }
})
