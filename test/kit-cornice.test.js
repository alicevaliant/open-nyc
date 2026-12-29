import test from 'node:test'
import assert from 'node:assert/strict'
import { corniceBands } from '../src/kit/cornice.js'

test('a cornice steps in depth without a gap in the face or an offset at the ends', () => {
  const joints = []
  corniceBands({ box: (...args) => joints.push(args) }, -0.1, 9.2, 8.63, [
    [8.945, 0, 0.11, 0x654321],
    [9, -0.07, 0.45, 0xeeeedd],
  ])
  assert.deepEqual(joints, [
    [-0.1, 8.63, 0, 9.2, 8.945, 0.11, 0x654321],
    [-0.1, 8.945, -0.07, 9.2, 9, 0.45, 0xeeeedd],
  ])
})
