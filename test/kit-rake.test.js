import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { rakeBands, traceryBar } from '../src/kit/rake.js'

const frame = mesh => rowFrame(mesh, [13, 9], [62, -31], -0.725)
const trim = 0x8c6959, stone = 0x6d6e64, shade = 0x534d48

test('rake: both slopes keep their direction and each coping returns before the next course', () => {
  const actual = new Batch(), expected = new Batch()
  const f = frame(actual), { face } = frame(expected)
  for (const x of [0, 12.9]) {
    const y = 17.2 - Math.abs(x - 6.38) * 0.456
    rakeBands(f, [x, y], [6.38, 17.2], [
      [-0.14, 0, 0.26, trim, shade],
      [0, 0.1, 0.31, stone],
    ], { back: -0.08 })
    for (const [dy, h, z, color, cap] of [[-0.14, 0, 0.26, trim, shade], [0, 0.1, 0.31, stone, stone]]) {
      face([[x, y + dy, z], [6.38, 17.2 + dy, z], [6.38, 17.2 + h, z], [x, y + h, z]], color)
      face([[x, y + h, z], [6.38, 17.2 + h, z], [6.38, 17.2 + h, -0.08], [x, y + h, -0.08]], cap)
    }
  }
  assert.deepEqual(actual.pack(), expected.pack())
})

test('rake: plumb-first pediment returns to zero; a flat band can run downwards', () => {
  const faces = [], f = { face: points => faces.push(points) }
  rakeBands(f, [1, 2], [4, 6], [[0, 0.25, 0.5, stone]], { back: 0, plumbFirst: true })
  rakeBands(f, [1, 2], [4, 6], [[0, -0.25, 0.25, shade]])
  assert.deepEqual(faces, [
    [[1, 2, 0.5], [1, 2.25, 0.5], [4, 6.25, 0.5], [4, 6, 0.5]],
    [[1, 2.25, 0.5], [1, 2.25, 0], [4, 6.25, 0], [4, 6.25, 0.5]],
    [[1, 2, 0.25], [4, 6, 0.25], [4, 5.75, 0.25], [1, 1.75, 0.25]],
  ])
})

test('tracery: the raised diagonal has two long returns, the flat rail has none', () => {
  const actual = new Batch(), expected = new Batch()
  const f = frame(actual), { face } = frame(expected)
  traceryBar(f, [1, 2], [4, 6], 0.5, 0.19, trim, { back: -0.13, shade })
  traceryBar(f, [4, 6], [1, 6], 0.1, -0.1, stone)
  face([[1.2, 1.85, 0.19], [4.2, 5.85, 0.19], [3.8, 6.15, 0.19], [0.8, 2.15, 0.19]], trim)
  face([[1.2, 1.85, -0.13], [4.2, 5.85, -0.13], [4.2, 5.85, 0.19], [1.2, 1.85, 0.19]], shade)
  face([[3.8, 6.15, -0.13], [0.8, 2.15, -0.13], [0.8, 2.15, 0.19], [3.8, 6.15, 0.19]], shade)
  face([[4, 6.05, -0.1], [1, 6.05, -0.1], [1, 5.95, -0.1], [4, 5.95, -0.1]], stone)
  assert.deepEqual(actual.pack(), expected.pack())
})

test('tracery: a zero-length chord cannot supply a normal', () => {
  const mesh = new Batch()
  assert.throws(() => traceryBar(frame(mesh), [1, 2], [1, 2], 0.1, 0, stone), /distinct endpoints/)
  assert.equal(mesh.pos.length, 0)
})
