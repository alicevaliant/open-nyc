import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2042960.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 60, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2042960 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2042960)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('the Unionport gable, projecting bell tower and low rear annex have independent roof profiles', () => {
  near(top(10.14, 10), 19.03)
  near(top(5.3, 10), 15.885)
  near(top(10.22, 0), 20.89)
  near(top(18.23, -2.62), 29.43)
  near(top(16.22, -2.62), 26.274, 0.05)
  near(top(-2, 24.7), 5.67)
  near(top(-4, 24.7), 4.84)
  assert.equal(top(-3, 12), undefined)
})

test('the porch stands clear of the doors and the tower has three separate high lights', () => {
  for (const x of [7.6, 10, 12.4]) {
    near(hit(x + 0.22, 2.5).d, -0.116)
    near(top(x, -2.12), 5.62)
    near(top(x, -3.47), 0.34)
  }
  for (let i = -2; i <= 2; i++) assert.equal(hit(10 + i * 0.98, 7.2).kind, 9.375)
  for (const x of [17.1, 18.23, 19.36]) near(hit(x, 22.7, -8).d, -5.238)
  near(hit(18.795, 22.7, -8).d, -5.36)
})
