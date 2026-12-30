import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { bars } from '../src/kit/bars.js'

test('a grille can straddle an axis or include both ends of a measured span', () => {
  const boxes = []
  const frame = { box: (...args) => boxes.push(args) }
  const iron = [[0.012, 1, 2, -0.07, -0.04, 0x25252b]]
  bars(frame, { x: 3, pitch: 0.116, first: -3, count: 7 }, iron)
  for (let i = -3; i <= 3; i++) {
    const x = 3 + i * 0.116
    assert.deepEqual(boxes[i + 3], [x - 0.012, 1, -0.07, x + 0.012, 2, -0.04, 0x25252b])
  }
  boxes.length = 0
  bars(frame, { x: 1, span: 0.8, divisions: 4, count: 5 }, iron)
  assert.deepEqual(boxes.map(b => b[0]), [1, 1.2, 1.4, 1.6, 1.8].map(x => x - 0.012))
})

test('two-step brackets preserve measured centres and packed order on a rotated wall', () => {
  const mesh = new Batch(), reference = new Batch()
  const frame = batch => rowFrame(batch, [0, 0], [3, 4], -0.68)
  const { box } = frame(reference)
  const w = 6.13
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * w / 12
    box(x - 0.08, 14.39, 0.09, x + 0.08, 14.77, 0.27, 0x25252b)
    box(x - 0.10, 14.59, 0.24, x + 0.10, 14.77, 0.4, 0x35413f)
  }
  bars(frame(mesh), { x: 0, count: 12, span: w, first: 0.5 }, [
    [0.08, 14.39, 14.77, 0.09, 0.27, 0x25252b],
    [0.10, 14.59, 14.77, 0.24, 0.4, 0x35413f],
  ])
  assert.deepEqual(mesh.pos, reference.pos)
  assert.deepEqual(mesh.pack(), reference.pack())
})

test('profile selection sees zero-based indices and local centres, even between stations', () => {
  const boxes = []
  const frame = { box: (...args) => boxes.push(args) }
  const post = [[0.05, 0, 1, 0, 0.1, 1], [0.075, 1, 1.1, 0, 0.15, 2]]
  const stud = [[0.02, 0.1, 0.9, 0, 0.04, 3]]
  bars(frame, { x: 1, count: 3, pitch: 0.5, first: 0.5 }, (i, center) => {
    assert.equal(center, [1.25, 1.75, 2.25][i])
    return i % 2 ? stud : post
  })
  assert.deepEqual(boxes.map(b => b[6]), [1, 2, 3, 1, 2])
})

test('ambiguous or invalid bar spacing fails before emission', () => {
  const frame = { box: () => assert.fail('unexpected geometry') }
  for (const spec of [{}, { pitch: 1, span: 2 }, { pitch: 0 }, { pitch: 1, count: Infinity }, { span: 2, divisions: 0 }]) {
    assert.throws(() => bars(frame, { x: 0, count: 2, ...spec }, [[0.1, 0, 1, 0, 0.2, 1]]), /bar/)
  }
})
