import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1084034.js'
import spec from '../surveys/1084034.json' with { type: 'json' }

test('only the matched building part selects the 1084034 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1084034))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1084034 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1084034), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('two open belfries above a solid shaft, with four and three arches per side', () => {
  for (let i = 0; i < 4; i++) {
    const x = 3.525 - 3.13 + (i + 0.5) * 6.26 / 4
    assert.equal(hit(x, 30, -1), undefined)
    assert.ok(hit(x, 34.7, -1))
  }
  for (const x of [1.925, 3.525, 5.125]) assert.equal(hit(x, 39, -1), undefined)
  near(hit(3.525, 31, -1).d, 0.487)
  near(top(3.525, 3.627), 49.319)
  near(top(4.525, 3.627), 46.7514)
})

test('conical apse and crossing rise clear of the aisles', () => {
  near(top(31, 11), 24.238 - 1.24 * 1.345)
  near(top(31, 16), 24.238 - 1.24 * 3.655)
  near(top(18.984, 2), 20.096 - 1.21)
  near(top(31, 1), 5.86)
  near(top(31, 4), 11.28)
  assert.ok(top(2, 12.28) > 18 && top(2, 12.28) < 19)
  assert.equal(top(30, 23), undefined)
  assert.ok(hit(16.83, 9, -2).kind > 9)
  assert.equal(top(12, -0.75), undefined)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
