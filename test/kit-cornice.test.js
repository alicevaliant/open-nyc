import test from 'node:test'
import assert from 'node:assert/strict'
import { cornice, corniceBands } from '../src/kit/cornice.js'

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

function brackets(length, spacing) {
  const boxes = []
  cornice({ length, box: (...args) => boxes.push(args) }, {
    bottom: 8, courses: [[9, 0, 0.1, 1]],
    brackets: {
      left: 0.25, right: 0.5, width: 0.25, ...spacing,
      steps: [[8.5, 9, 0, 0.3, 2], [8.25, 8.5, 0, 0.2, 3]],
    },
  })
  assert.deepEqual(boxes.shift(), [0, 8, 0, length, 9, 0.1, 1])
  return boxes
}

test('a fitted count respects both margins and repeats the entire stepped profile', () => {
  const boxes = brackets(4, { count: 3 })
  assert.deepEqual(boxes.map(b => b[0]), [0.25, 0.25, 1.75, 1.75, 3.25, 3.25])
  assert.deepEqual(boxes.slice(-2), [[3.25, 8.5, 0, 3.5, 9, 0.3, 2], [3.25, 8.25, 0, 3.5, 8.5, 0.2, 3]])
  assert.equal(brackets(4, { count: 1 })[0][0], 1.75)
})

test('fixed pitch leaves the remainder at right and omits dentils on narrow returns', () => {
  assert.deepEqual(brackets(3.75, { pitch: 1 }).map(b => b[0]), [0.25, 0.25, 1.25, 1.25, 2.25, 2.25])
  assert.equal(brackets(1.3, { pitch: 0.3 }).length, 4)
  assert.deepEqual(brackets(0.9, { pitch: 1 }), [])
  for (const spacing of [{ pitch: 0 }, { count: 0 }, { count: 10 }, { count: 2, pitch: 1 }])
    assert.throws(() => brackets(2, spacing), /bracket|spacing/)
})
