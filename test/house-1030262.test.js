import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1030262.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6155.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1030262))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1030262 + 1), undefined)
match(feature, rings, 1030262)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('1030262: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('140 West 79th: open side courts and stepped roof above both terraces', () => {
  for (const x of [2.6, 21.1]) {
    near(top(x, 0.92), 43.04)
    near(top(x, 23.6), 43.04)
    assert.equal(top(x, 13), undefined)
  }
  near(top(3, 3), 45.99)
  near(top(20, 3), 43.04)
  near(top(10.4, 6), 43.04)
  near(top(11, 10), 48.64)
  near(top(11, 19), 51.86)
})

test('140 West 79th: masonry returns, multi-light sash, iron rail and barrel canopy', () => {
  const front = (x, y) => hit(x, y, -6)
  near(front(14.73, 2).d, -0.17)
  near(front(14.95, 2).d, -0.048)
  assert.equal(front(14.95, 2).kind, 9.375)
  near(front(15.3, 6.24).d, -0.766)
  near(front(16.5, 3.79).d, -0.62)
  near(front(11.96, 3.32).d, -4.82)
  near(front(11.96, 4.43).d, -0.488)
  near(top(11.96, -3), 3.7)
  near(top(12.5, -4.83) ?? -1, -1)
})
