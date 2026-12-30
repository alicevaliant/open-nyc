import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { trimBands } from '../src/kit/trim.js'

test('trim: a projecting lintel precedes the sill and its shadow in the packed mesh', () => {
  const actual = new Batch(), expected = new Batch()
  const frame = mesh => rowFrame(mesh, [13, 9], [62, -31], -0.725)
  const l = 1.17 - 0.54, r = 1.17 + 0.54, y = 5.88, h = 7.69
  const iron = 0x343840, black = 0x24242c
  trimBands(frame(actual), l, r, [
    [h, h + 0.245, 0.12, -0.19, 0.086, iron],
    [y - 0.12, y, 0.07, -0.19, 0.125, iron],
    [y - 0.15, y - 0.12, 0.04, -0.03, 0.079, black],
  ])
  const { box } = frame(expected)
  box(l - 0.12, h, -0.19, r + 0.12, h + 0.245, 0.086, iron)
  box(l - 0.07, y - 0.12, -0.19, r + 0.07, y, 0.125, iron)
  box(l - 0.04, y - 0.15, -0.03, r + 0.04, y - 0.12, 0.079, black)
  assert.deepEqual(actual.pack(), expected.pack())
})

test('trim: overlapping courses can inset from a wall or project about an axis', () => {
  const boxes = []
  const f = { box: (...args) => boxes.push(args) }
  trimBands(f, 0, 8, [
    [10, 10.4, -0.125, -0.3, 0.05, 1],
    [10.35, 10.5, 0.25, -0.1, 0.2, 2],
  ])
  trimBands(f, 4, 4, [[10.5, 10.7, 0.5, 0, 0.3, 3]])
  assert.deepEqual(boxes, [
    [0.125, 10, -0.3, 7.875, 10.4, 0.05, 1],
    [-0.25, 10.35, -0.1, 8.25, 10.5, 0.2, 2],
    [3.5, 10.5, 0, 4.5, 10.7, 0.3, 3],
  ])
})
