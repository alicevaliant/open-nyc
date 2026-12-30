import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ORIGIN, TILE } from '../src/geo.js'
import { buildLayers } from '../src/tiles.js'

test('only a nonempty roof gets a study slot, anchored outside its courtyard', () => {
  const ring = (points) => [...points, points[0]].map(([x, y]) => ({ x, y }))
  const shapes = [
    [ring([[10, 10], [20, 10], [30, 10]])],
    [
      ring([[40, 40], [80, 40], [80, 80], [40, 80]]),
      ring([[45, 45], [45, 75], [75, 75], [75, 45]]),
    ],
  ]
  const building = {
    length: shapes.length,
    feature: (i) => ({
      id: i + 1,
      type: 3,
      extent: TILE,
      properties: { render_height: 12 },
      loadGeometry: () => shapes[i],
    }),
  }
  const match = (f) => ({ bin: 1000000 + f.id })
  const fitted = []
  function study(f, rings, bin) {
    fitted.push(bin)
    return (m) => m.flat([[40, 40], [44, 40], [44, 44], [40, 44]], 13, 0xffffff)
  }
  const [, near] = buildLayers({ building }, ...ORIGIN, match, null, null, { study })
  assert.deepEqual(fitted, [1000002])
  assert.equal(near.buildings.length, 5)
  const [x, z, first, end, bin] = near.buildings
  assert.equal(bin, 1000002)
  assert.ok(x > 40 && x < 80 && z > 40 && z < 80)
  assert.ok(x < 45 || x > 75 || z < 45 || z > 75)
  assert.deepEqual(near.studies, [{ slot: 0, count: end - first - 6 }])
})
