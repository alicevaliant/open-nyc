import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../src/geo.js'
import { rowFrame } from '../src/row-frame.js'
import { frontPlan, depthPlan } from '../src/kit/plan.js'
import { Batch } from '../src/batch.js'

test('an oblique survey keeps its setbacks and point order going into and out of a row frame', () => {
  const ring = [[100, 200], [103, 204], [107, 201], [104, 197]]
  const plan = frontPlan(ring), depth = depthPlan(ring)
  const width = 5 * TILE / 4096
  assert.equal(plan[0][0], 0)
  assert.ok(Math.abs(plan[1][0] - width) < 1e-12)
  assert.ok(Math.abs(depth[2][1] - width) < 1e-12)
  const m = new Batch()
  rowFrame(m, ring[0], ring[1]).face(plan.map(([x, z]) => [x, 0, z]), 0)
  assert.deepEqual(m.pack().position, Float32Array.from(ring.flatMap(([a, b]) => [a * TILE / 4096, 0, b * TILE / 4096])))
  assert.deepEqual(depth, plan.map(([x, z]) => [x, -z]))
})
