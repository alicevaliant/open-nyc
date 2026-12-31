import assert from 'node:assert/strict'
import test from 'node:test'
import { mergeTrees } from '../src/inventory.js'

test('dense and sparse inventories use the same unrounded six-metre neighborhoods', () => {
  // Bin (-2, 1) before Float32 rounding. Remove the diagonal (-3, 2),
  // keep (0, 1), and preserve the bits and order of both survivors.
  const trunk = [-6 - 1e-9, 1, 6, 9]
  const input = new Float32Array([0, -0, 6, 8, -18, 0, 12, 7, 20, 2, 30, 6])
  const original = input.slice()
  for (const trees of [[trunk], [trunk, trunk, trunk, [60, 1, 60, 10]]]) {
    const merged = mergeTrees(input, trees)
    assert.deepEqual(merged, new Float32Array([...trees.flat(), 0, -0, 6, 8, 20, 2, 30, 6]))
    assert.equal(merged.buffer.byteLength, merged.byteLength)
    assert.deepEqual(input, original)
  }
  assert.equal(mergeTrees(input, []), input)
})

test('packed keys beyond exact integer range keep forward rounding', () => {
  const x = 6 * 2 ** 37
  const trees = [[x, 0, 12, 7], [x, 0, 12, 8]]
  // At 2^53 + 2, adding one rounds up by two; subtracting one cannot undo it.
  const merged = mergeTrees(new Float32Array([x, 0, 24, 9]), trees)
  assert.deepEqual(merged, new Float32Array(trees.flat()))
})
