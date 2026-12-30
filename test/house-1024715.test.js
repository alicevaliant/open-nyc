import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1024715.js'
import spec from '../surveys/1024715.json' with { type: 'json' }

test('only the matched building part selects the 1024715 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1024715))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1024715 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1024715), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('packed geometry stays finite, nondegenerate and within the individual mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('three pairs of bronze-framed doors, projecting metal deck, separate low canopy', () => {
  for (const x of [3.5, 4.44, 5.3, 6.21, 7.02, 7.84]) {
    const glass = hit(x, 1.7, -5)
    assert.equal(glass.kind, 9.375)
    near(glass.d, -0.119)
  }
  for (const x of [3, 4.9, 6.63, 8.38]) near(hit(x, 2.2, -5).d, -0.23)
  near(hit(6, 3.5, -5).d, -3.78)
  near(hit(6, 6.32, -5).d, -1.69)
  for (const x of [5.59, 9.24]) near(hit(x, 8.55, -5).d, -1.675)
  near(top(5.2, -3.1), 3.91)
  near(top(5.2, -1.4), 9.108)
  assert.equal(top(5.2, -4), undefined)
})

test('laser section from low hall to stepped western roof and high monitor', () => {
  near(top(1, 14), 12.39)
  near(top(8, 14), 13.9)
  near(top(21, 1.8), 18.61)
  near(top(21, 7), 20.76)
  near(top(21, 15), 23)
  near(top(21, 23), 20.76)
  assert.equal(top(10, 31), undefined)
})
