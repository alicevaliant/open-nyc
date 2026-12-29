import { test } from 'node:test'
import assert from 'node:assert/strict'
import earcut from 'earcut'
import { roofCap } from '../src/kit/roofs.js'
import { rowFrame } from '../src/row-frame.js'

test('a sloping, notched cap follows the plan triangulation in a rotated frame', () => {
  const vertices = []
  const batch = { indices: [], vertex: (...args) => vertices.push(args) - 1 }
  const frame = rowFrame(batch, [0, 0], [0, 10], -0.5)
  const plan = [[0, 0], [6, 0], [6, -4], [3, -4], [3, -2], [0, -2]]
  const rim = roofCap(frame, plan, (x, z) => 12 + x / 2 + z, 0x746e68)
  assert.deepEqual(rim, [
    [0, 12, 0], [6, 15, 0], [6, 11, -4], [3, 9.5, -4], [3, 11.5, -2], [0, 10, -2],
  ])
  const expected = earcut(plan.flat()).map(i => {
    const [x, y, z] = rim[i]
    return [0 - z, y - 0.5, x, 0x746e68, 1, 5, 0]
  })
  assert.deepEqual(vertices, expected)
  assert.deepEqual(batch.indices, expected.map((_, i) => i))
})

test('a flat cap omits the court and returns its wall points after the outer rim', () => {
  const outline = [[0, 0], [8, 0], [8, -6], [0, -6]]
  const court = [[2, -1], [6, -1], [6, -4], [2, -4]]
  let area = 0
  function face([[x, , z], [u, , v], [p, , q]]) {
    area += Math.abs((u - x) * (q - z) - (v - z) * (p - x)) / 2
  }
  const rim = roofCap({ face }, outline, 14, 0x938d82, court)
  assert.equal(area, 8 * 6 - 4 * 3)
  assert.deepEqual(rim, [...outline, ...court].map(([x, z]) => [x, 14, z]))
})
