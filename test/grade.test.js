import test from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { frontage } from '../src/facades.js'
import { approaches } from '../src/grade.js'
function apron(road, lots, blind = false) {
  const layer = new Batch(),
    m = new Batch(),
    aprons = approaches(lots)
  const width = frontage(road, aprons.fit)(5, 0, 1, 0)
  assert.equal(width, 8)
  aprons.add(layer, 0, 0, 10, 0, 10, width)
  layer.vertex(0, 0, 0, 0, 1, blind ? 1 : 1 + 5 / 16)
  aprons.finish(m)
  return indexSurface(m.pos, m.indices)
}
test('an angled setback supports the stoop and meets the walk in either road direction', () => {
  for (const road of [
    [-5, -10, 15, -14, 4, 0],
    [15, -14, -5, -10, 4, 0],
  ]) {
    const h = apron(road)
    assert.equal(h(1, -1.17), -0.725)
    assert.equal(h(1, -3), -Infinity)
    assert.equal(h(9, -3), -0.725)
    assert.equal(h(9, -5), -Infinity)
    assert.equal(apron(road, [], true)(1, -1), -Infinity)
  }
})
test('pavement meeting a parking court stays below the parking surface', () => {
  const h = apron(
    [0, -13, 10, -13, 4, 0],
    [
      [
        [
          [1, -3],
          [7, -3],
          [7, -1],
          [1, -1],
        ],
      ],
    ],
  )
  assert.equal(h(4, -2), -0.985)
})

test('a door return meeting a second street stays below the roadbed', () => {
  const h = apron([-5, -13, 15, -13, 4, 0, 12, -20, 12, 20, 4, 0])
  assert.ok(h(9, -2) < -0.86)
})
