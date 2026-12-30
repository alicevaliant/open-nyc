import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { panel } from '../src/kit/panel.js'
import { rectReveal, sashFrame } from '../src/kit/sash.js'

function packed(draw) {
  const mesh = new Batch()
  draw(rowFrame(mesh, [4, 7], [68, 55], 1.125))
  return mesh.pack()
}

const stone = 0xab957e, iron = 0x47433b

test('rectangular reveal follows the sill, right jamb, head and left jamb with individual light', () => {
  const actual = packed(f => rectReveal(f, 1, 2, 3, 5, {
    to: -0.2, color: stone, light: [1, 0.8, 0.52, 0.69],
  }))
  assert.deepEqual(actual, packed(({ face }) => {
    face([[1, 2, 0], [3, 2, 0], [3, 2, -0.2], [1, 2, -0.2]], stone)
    face([[3, 2, 0], [3, 5, 0], [3, 5, -0.2], [3, 2, -0.2]], stone, 0, 0.8)
    face([[3, 5, 0], [1, 5, 0], [1, 5, -0.2], [3, 5, -0.2]], stone, 0, 0.52)
    face([[1, 5, 0], [1, 2, 0], [1, 2, -0.2], [1, 5, -0.2]], stone, 0, 0.69)
  }))
})

test('a reveal can also start at the glass plane and return to projecting trim', () => {
  const faces = []
  const f = { face: (points, color, kind, light) => faces.push([points.map(p => p[2]), light]) }
  rectReveal(f, 1, 2, 3, 5, { from: -0.18, to: 0.04, color: iron, light: 0.68 })
  assert.deepEqual(faces, Array(4).fill([[-0.18, -0.18, 0.04, 0.04], 0.68]))
})

test('solid stiles precede inset rails at the listed heights, not a uniform division', () => {
  const actual = packed(f => sashFrame(f, 1, 2, 3, 5, {
    stiles: [0.065, -0.23, -0.053, stone],
    rails: [0.056, -0.21, -0.094, iron], at: [2, 4.944, 3.7], inset: 0.06,
  }))
  assert.deepEqual(actual, packed(({ box }) => {
    box(1, 2, -0.23, 1.065, 5, -0.053, stone)
    box(2.935, 2, -0.23, 3, 5, -0.053, stone)
    for (const y of [2, 4.944, 3.7]) box(1.06, y, -0.21, 2.94, y + 0.056, -0.094, iron)
  }))
})

test('flat rails can follow solid stiles and a separate glazed layer without duplicating either', () => {
  const actual = packed(f => {
    sashFrame(f, 1, 2, 3, 5, { stiles: [0.061, -0.21, -0.118, iron] })
    panel(f, 1, 2, 3, 5, -0.2, 0x87999e, 9.375)
    sashFrame(f, 1, 2, 3, 5, { rails: [0.059, -0.115, stone], at: [2, 4.941] })
  })
  assert.deepEqual(actual, packed(f => {
    for (const x of [1, 2.939]) f.box(x, 2, -0.21, x + 0.061, 5, -0.118, iron)
    panel(f, 1, 2, 3, 5, -0.2, 0x87999e, 9.375)
    panel(f, 1, 2, 3, 2.059, -0.115, stone)
    panel(f, 1, 4.941, 3, 5, -0.115, stone)
  }))
})
