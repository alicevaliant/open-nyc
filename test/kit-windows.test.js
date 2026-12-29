import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/tiles.js'
import { rowFrame } from '../src/row-frame.js'
import { dividedLight } from '../src/kit/windows.js'

test('divided light: inner muntins leave the frame to the study and preserve glass coordinates', () => {
  const mesh = new Batch()
  const f = rowFrame(mesh, [0, 0], [1, 0], 2)
  dividedLight(f, 1, 0, 3, 4, -0.5, 0x445566, {
    trim: 0xabcdef, edges: false,
    bars: [
      { columns: 2, z: -0.25, half: 0.125 },
      { rows: 2, z: -0.125, half: 0.25 },
    ],
  })
  assert.deepEqual(mesh.pos, [
    1, 2, -0.5, 3, 2, -0.5, 3, 6, -0.5, 1, 6, -0.5,
    1.875, 2, -0.25, 2.125, 2, -0.25, 2.125, 6, -0.25, 1.875, 6, -0.25,
    1, 3.75, -0.125, 3, 3.75, -0.125, 3, 4.25, -0.125, 1, 4.25, -0.125,
  ])
  assert.deepEqual(mesh.detail.slice(0, 12), [-1, 1, 9.375, -3, 1, 9.375, -3, 1, 9.375, -1, 1, 9.375])
  assert.deepEqual(mesh.colors.slice(12, 15), [0xab, 0xcd, 0xef])
})

test('divided light: emit rails before stiles when specified, with heavier outer rails', () => {
  const faces = []
  const f = { face: ([a, , c]) => faces.push([a, c]) }
  dividedLight(f, 1, 2, 3, 6, 0, 0x445566, {
    trim: 0xabcdef,
    bars: [
      { rows: 2, z: 0.1, half: i => i === 1 ? 0.02 : 0.04 },
      { columns: 1, z: 0.2, half: 0.03 },
    ],
  })
  assert.deepEqual(faces, [
    [[1, 2, 0], [3, 6, 0]],
    [[1, 1.96, 0.1], [3, 2.04, 0.1]],
    [[1, 3.98, 0.1], [3, 4.02, 0.1]],
    [[1, 5.96, 0.1], [3, 6.04, 0.1]],
    [[0.97, 2, 0.2], [1.03, 6, 0.2]],
    [[2.97, 2, 0.2], [3.03, 6, 0.2]],
  ])
})
