import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy, studiesFor } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import {
  assertTriangleAreas, loadHouseFixture, meshProbe, outwardPoints, packMatchedRing,
} from '../../../support/house-mesh.js'
import spec from '../../../surveys/1016131.json' with { type: 'json' }

test('200 Park Avenue South: north end bay, not the L-shaped street wing', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  const local = position.slice(), glass = [], span = Math.hypot(8, 14)
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 2797 * TILE / 4096, dz = position[i + 2] + 5663 * TILE / 4096
    const x = (8 * dx - 14 * dz) / span, z = (14 * dx + 8 * dz) / span
    const y = position[i + 1] + 0.68
    local.set([x, y, z], i)
    if (detail[i + 2] === 9.375) {
      assert.ok(x > 1.6 && x < 6.78 && z < -0.19)
      if (x < 3) glass.push(y)
    }
  }
  assert.equal(glass.length, 32)
  assert.deepEqual(glass.map(y => +y.toFixed(2)).slice(-4), [59.93, 62.65, 63.8, 66.73])
  const at = indexSurface(local, index)
  assert.ok(Math.abs(at(3.4, -3) - 72.51) < 0.01)
  assert.ok(Math.abs(at(4, 0.92) - 70.01) < 0.01)
  assert.equal(at(-4, -3, -2), -2)
})

test('Park Avenue: three separate recessed sashes per upper tier and four ledge blocks', () => {
  const { match, feature } = loadHouseFixture(spec, studiesFor)
  const { position, index, detail } = packMatchedRing(match, feature, spec.bin)
  const points = outwardPoints(position, spec.ring)
  assertTriangleAreas(points, index, 1e-6)
  const hit = meshProbe(points, index, detail)
  const front = (x, y) => hit([x, y, 1], [0, 0, -1])
  for (const [y, h] of spec.fit.rows) {
    const low = y + 0.6
    for (const x of [2.36, 4.2, 6.03]) {
      const pane = front(x, low), rail = front(x, (y + h) / 2)
      assert.equal(pane.kind, 9.375)
      assert.ok(pane.z < -0.24 && rail.z > pane.z && rail.z < 0)
      assert.equal(rail.kind, 0)
    }
    for (const x of [3.28, 5.11]) {
      const post = front(x, low)
      assert.equal(post.kind, 0)
      assert.ok(post.z > 0)
      // Sight along the wall between glass and stone. Both jambs must be lined.
      const a = hit([x - 0.45, low, -0.1], [1, 0, 0])
      const b = hit([x + 0.45, low, -0.1], [-1, 0, 0])
      assert.ok(a.x < x && x < b.x && b.x - a.x > 0.3 && b.x - a.x < 0.4)
    }
  }
  for (const x of [1.45, 3.28, 5.11, 6.95]) {
    assert.ok(front(x, 8.9).z > 0.2 && front(x, 9.1).z > 0.3)
  }
  assert.ok(front(4.2, 8.9).z < 0.01)
})
