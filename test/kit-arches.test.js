import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archHead } from '../src/kit/arches.js'

test('round head joins the wall and inset fan in segment order, from right to left', () => {
  const faces = []
  const frame = { face: (...args) => faces.push(args) }
  archHead(frame, { x: 4, spring: 5, radius: 2, segments: 2 }, ({ spandrel, band, fan }) => {
    spandrel(9, 0x885533)
    band(0, 0, 0, -0.25, 0x331100)
    fan(-0.25, 0x445566, 9.375)
  })
  const right = [6, 5, 0], peak = [4, 7, 0], left = [2, 5, 0]
  const a = [6, 5, -0.25], b = [4, 7, -0.25], c = [2, 5, -0.25], center = [4, 5, -0.25]
  assert.deepEqual(faces, [
    [[right, peak, [4, 9, 0], [6, 9, 0]], 0x885533],
    [[right, peak, b, a], 0x331100],
    [[a, b, center], 0x445566, 9.375],
    [[peak, left, [2, 9, 0], [4, 9, 0]], 0x885533],
    [[peak, left, c, b], 0x331100],
    [[b, c, center], 0x445566, 9.375],
  ])
})

test('elliptical head carries a sloping molding across both radii', () => {
  const faces = []
  const frame = { face: points => faces.push(points) }
  archHead(frame, { x: 4, spring: 5, radius: 2, rise: 1, segments: 4 }, ({ band }) => {
    band(-0.25, 0.1, 0.5, 0.3, 0xeeeecc)
  })
  assert.equal(faces.length, 4)
  assert.deepEqual(faces[0][0], [5.75, 5, 0.1])
  assert.deepEqual(faces[0][3], [6.5, 5, 0.3])
  assert.deepEqual(faces[1][1], [4, 5.75, 0.1])
  assert.deepEqual(faces[1][2], [4, 6.5, 0.3])
  for (let i = 1; i < faces.length; i++) {
    assert.deepEqual(faces[i - 1][1], faces[i][0])
    assert.deepEqual(faces[i - 1][2], faces[i][3])
  }
})
