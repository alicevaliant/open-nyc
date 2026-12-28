import { test } from 'node:test'
import assert from 'node:assert/strict'
import { indexSurface } from '../src/surfaces.js'
import { layout, maxProps } from '../src/road-layout.js'

const center = { x: 0, z: 0 }
const avenue = [-60, 0, 60, 0, 7, 0]
function street(...roads) {
  const { paving } = layout([roads.flat()], center)
  return indexSurface(paving.position, paving.index)
}

test('T junction keeps only the uninterrupted sidewalk, in either traffic direction', () => {
  for (const branch of [
    [0, 0, 0, 60, 5, 1],
    [0, 60, 0, 0, 5, 1],
  ]) {
    const height = street(avenue, branch)
    for (const x of [-6, 0, 6]) assert.ok(height(x, -8) > -0.7, `north sidewalk at ${x}`)
    assert.ok(height(0, 8) < -0.84, 'south arm stays at road level')
  }
  // A centerline split doesn't turn the four-way junction into two T junctions.
  const height = street(avenue, [0, 0, 0, 60, 5, 0], [0, 0, 0, -60, 5, 0])
  assert.ok(height(0, -8) < -0.84 && height(0, 8) < -0.84)
})

test('crosswalk bars are centered clear of both gutters', () => {
  const height = street(avenue, [0, -60, 0, 60, 5, 0])
  assert.ok(height(7, 0) > -0.84)
  assert.ok(height(7, -6.4) < -0.84 && height(7, 6.4) < -0.84)
  for (const z of [0.25, 0.4, 1.1, 1.5, 2.1, 4.6, 5.7]) assert.equal(height(7, -z), height(7, z))
})

test('a two-way road only gets interior dashes when both travel lanes fit', () => {
  const narrow = street(avenue)
  assert.ok(narrow(13, 3.1) < -0.84)
  const wide = street([-60, 0, 60, 0, 8, 0])
  const offset = (8 - 2.35) / 2
  assert.ok(wide(13, offset) > -0.84 && wide(13, -offset) > -0.84)
  assert.ok(wide(16, offset) < -0.84 && wide(16, -offset) < -0.84)
})

test('dense street layouts stay under the paving and prop caps including ground shadows', () => {
  const lines = Array.from({ length: 192 }, (_, i) => [-250, i * 2 - 192, 250, i * 2 - 192, 8, 1]).flat()
  const { paving, items } = layout([lines], center)
  assert.equal(items.length, maxProps)
  assert.ok(paving.index.length > 34000 && paving.index.length < 36000)
  assert.ok(paving.index.every((i) => i < paving.position.length / 3))
})

test('a shared corner has exactly one panel with stable joints as the nearer road changes', () => {
  const side = [0, -60, 0, 60, 5, 0]
  const corners = []
  for (const p of [
    { x: 3, z: 24 },
    { x: 24, z: 3 },
  ]) {
    const { position, index, detail } = layout([avenue, side], p).paving
    const panels = []
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k] * 3
      if (detail[a + 2] !== -2) continue
      const sample = indexSurface(position, index.subarray(k, k + 3))
      if (sample(8.37, 10.21) > -0.7)
        panels.push([detail[a] - position[a], detail[a + 1] - position[a + 2]])
    }
    assert.equal(panels.length, 1)
    corners.push(panels[0])
  }
  assert.deepEqual(corners[0], corners[1])
})
