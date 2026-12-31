import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2057020.json' with { type: 'json' }

const batch = new Batch()
const feature = loadHouseFeature(spec)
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

test('2057020 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2057020)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('twin belfries are open; the pitched nave steps down twice behind them', () => {
  for (const x of [2.78, 17.45]) {
    near(top(x, 2.57), 31.17)
    assert.equal(hit(x + 0.72, 20.49), undefined)
    near(hit(x, 20.49).d, 0.1)
  }
  near(top(10.45, 20), 21.34)
  near(top(4, 20), 18.115)
  near(top(10, 35), 16.72)
  near(top(10, 42), 7.46)
  assert.equal(top(1, 42), undefined)
})

test('the keyed oculus and arcade have glazing behind the brick face', () => {
  near(hit(10, 13.72).d, 0.17)
  for (const sign of [-1, 1]) {
    near(hit(10 + sign * 0.54, 13.72).d, 0.11)
    near(hit(10, 13.72 + sign * 0.55).d, 0.095)
  }
  for (let i = 0; i < 12; i++) {
    const rim = a => hit(10 + 1.7 * Math.cos(a), 13.72 + 1.7 * Math.sin(a)).d
    near(rim(i * Math.PI / 6), -0.253)
    near(rim((i + 0.5) * Math.PI / 6), -0.16)
  }
  for (let i = 0; i < 6; i++) {
    const x = 6.05 + 1.58 * i
    near(hit(x, 9.7).d, 0.16)
    near(hit(x, 10.95).d, -0.016)
    near(hit(x, 11.41).d, -0.2)
  }
})

test('arched entrance, six lights, central roundel and projecting stair', () => {
  for (let i = 0; i < 6; i++) assert.equal(hit(6.05 + 1.58 * i, 9.7).kind, 9.375)
  assert.equal(hit(10, 13.62).kind, 9.375)
  near(top(7, -1.14), 7.54)
  near(top(7, -2.18), 0.84)
  near(hit(10.42, 2).d, -0.089)
})
