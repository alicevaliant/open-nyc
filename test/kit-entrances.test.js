import test from 'node:test'
import assert from 'node:assert/strict'
import { cappedSteps } from '../src/kit/entrances.js'

test('three risers below a recessed landing leave two capped treads in front of it', () => {
  const boxes = [], frame = { box: (...args) => boxes.push(args) }
  const brick = 0x915142, stone = 0xbca583
  const railEnd = cappedSteps(frame, {
    start: -0.25, height: 0.5625, risers: 3, run: 0.25,
    bottom: -0.125, thickness: 0.0625, nosing: 0.03125,
    body: [1, 3, brick], tread: [0.9375, 3.0625, stone],
  })
  assert.equal(railEnd, 0.25)
  assert.deepEqual(boxes, [
    [1, -0.125, -0.25, 3, 0.3125, 0, brick],
    [0.9375, 0.3125, -0.25, 3.0625, 0.375, 0.03125, stone],
    [1, -0.125, 0, 3, 0.125, 0.25, brick],
    [0.9375, 0.125, 0, 3.0625, 0.1875, 0.28125, stone],
  ])
})
