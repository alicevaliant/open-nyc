import test from 'node:test'
import assert from 'node:assert/strict'
import { curtainGrid } from '../src/kit/curtain.js'

test('curtain grid follows uneven joints; mullions span both storeys', () => {
  const calls = []
  const f = {
    face: ([a, , c], color, kind) => calls.push([a, c, color, kind]),
    box: (...args) => calls.push(args),
  }
  curtainGrid(f, {
    bays: [-1, 0, 2], levels: [4, 7], bottom: 0, z: -1,
    glass: (col, row) => row * 2 + col,
    rail: y => calls.push(y),
    mullion: { half: i => i === 1 ? 0.25 : 0.5, back: -0.5, front: 0.125, color: 9 },
  })
  assert.deepEqual(calls, [
    [[-1, 0, -1], [0, 4, -1], 0, 9.375], [[0, 0, -1], [2, 4, -1], 1, 9.375], 4,
    [[-1, 4, -1], [0, 7, -1], 2, 9.375], [[0, 4, -1], [2, 7, -1], 3, 9.375], 7,
    [-1.5, 0, -1.5, -0.5, 7, -0.875, 9], [-0.25, 0, -1.5, 0.25, 7, -0.875, 9],
    [1.5, 0, -1.5, 2.5, 7, -0.875, 9],
  ])
})
