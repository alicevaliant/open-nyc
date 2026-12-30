import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1009433.json' with { type: 'json' }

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

test('1009433 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 1009433)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('West 8th deck and stepped rear rise behind the bracketed cornice', () => {
  near(top(8,3),26.56)
  near(top(8,13),33.39)
  near(top(8,20),30.9)
  near(top(3,0),27.45)
})

test('six projecting outer pairs under a flush attic; center pair remains flat', () => {
  for (const y of [5.44,8.61,11.78,14.84,17.92,20.8]) {
    for (const x of [1.5,2.75]) {
      const glass = hit(x,y)
      assert.equal(glass.kind,9.375)
      near(glass.d,-.385,.008)
    }
    near(hit(8,y).d,-.071)
  }
  near(hit(1.5,23.81).d,-.071)
  near(hit(8,4.48).d,-.91)
})
