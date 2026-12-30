import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, BufferAttribute } from 'three'
import { Batch } from '../src/tiles.js'
import { applySelection } from '../src/block.js'
import { rowFrame, brickFace } from '../src/row-frame.js'
import { panel } from '../src/kit/panel.js'

test('brick courses cross a panel seam and survive a selection without changing trim or glass', () => {
  const batch = new Batch()
  const frame = rowFrame(batch, [1815, -5934], [1800, -5942])
  for (const left of [0, 2.5]) panel(frame, left, 2, left + 2.5, 5, 0, 0xc96e50, brickFace)
  panel(frame, 1, 5, 4, 5.1, 0.1, 0xaf8775)
  panel(frame, 1, 3, 2, 4, 0.1, 0x667b83, 9.375)
  const { index, detail } = batch.pack()
  const g = new BufferGeometry()
  g.setAttribute('detail', new BufferAttribute(detail, 3))
  g.setIndex(new BufferAttribute(index, 1))
  g.userData.buildings = [0, 0, 0, index.length, 1015386]
  for (const select of [true, false]) {
    applySelection(g, select ? { x: 0, z: 0, bin: 1015386 } : null)
    const xs = [], kinds = []
    for (let i = 0; i < detail.length; i += 3) {
      xs.push(detail[i])
      kinds.push(detail[i + 2] - (select ? 10 : 0))
    }
    assert.deepEqual(xs, [0, 2.5, 2.5, 0, 2.5, 5, 5, 2.5, 0, 0, 0, 0, -1, -2, -2, -1])
    assert.deepEqual(kinds, [...Array(8).fill(brickFace), ...Array(4).fill(0), ...Array(4).fill(9.375)])
  }
})
