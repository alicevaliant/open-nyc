import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2012406.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d = -4, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2012406 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2012406)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Grote Street porch, aisle, nave and bell tower are separate levels', () => {
  near(top(4.42, 1), 3.73)
  near(top(4.725, 13), 5.38)
  near(top(12.9, 13), 15.91)
  near(top(7, 44), 7.33)
  near(top(18, 2), 21.35)
  near(top(19.15, 1.83), 25.22)
})

test('recessed doors, raised roundel, three shaft lights and horizontal louvres', () => {
  near(hit(2.4, 1.7).d, 2.85)
  near(hit(3.5, 1.7).d, 0)
  near(hit(14.8, 10.07).d, 3.34)
  const glass = hit(13.4, 10.2)
  near(glass.d, 3.53)
  assert.equal(glass.kind, 9.375)
  for (const y of [6.17, 11, 15.16]) assert.equal(hit(19.21, y).kind, 9.375)
  near(hit(19.1, 17.41).d, .2)
  near(hit(19.1, 17.57).d, .42)
})
