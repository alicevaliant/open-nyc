import test from 'node:test'
import assert from 'node:assert/strict'
import { sweptRail, turned } from '../src/kit/profiles.js'

test('a turned shaft closes each ring and carries the taper through the seam', () => {
  const faces = []
  turned({ face: points => faces.push(points) }, 3, 5, {
    segments: 8, color: 0x533820, profile: [[0, 0.5], [1, 0.5], [4, 0.25]],
  })
  assert.equal(faces.length, 16)
  assert.deepEqual(faces[0][0], [3.5, 0, 5])
  assert.deepEqual(faces.at(-1)[2], [3.25, 4, 5])
  assert.deepEqual(faces[1][0], faces[0][3])
})

test('the rail keeps the section upright across a landing; posts meet the same slope', () => {
  const faces = []
  const height = sweptRail({ face: (points, color) => faces.push({ points, color }) }, 1, {
    path: [[0, 3], [2, 2], [3, 2], [4, 1]],
    section: [[-0.2, 0, 1], [0.2, 0, 2], [0, -0.1, 3]],
  })
  assert.equal(faces.length, 9)
  assert.deepEqual(faces[3], { points: [[0.8, 2, 3], [0.8, 2, 2], [1.2, 2, 2], [1.2, 2, 3]], color: 1 })
  assert.deepEqual(faces[5].points[3], faces[3].points[0])
  assert.deepEqual([0, 1, 2.5, 3.75, 4].map(height), [3, 2.5, 2, 1.25, 1])
  assert.throws(() => height(4.1), RangeError)
})
