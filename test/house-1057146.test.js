import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1057146.js'
import spec from '../surveys/1057146.json' with { type: 'json' }

test('only the matched building part selects the 1057146 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1057146))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1057146 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1057146), undefined)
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

test('west double sashes behind relief panels, narrow lights between pairs', () => {
  for (const h of [5.15,8.07,13.91,25.59,46.03]) {
    near(hit(25.02,h+0.29,-1).d,0.24)
    near(hit(5.46,h+0.29,-1).d,0.24)
    near(hit(25.45,h+0.29,-1).d,0.176)
  }
  near(hit(25.45,6.585,-1).d,-0.31)
  near(hit(23,12.27,-1).d,-0.27)
})

test('roof interior, raised masses and light court', () => {
  near(top(8,6),48.04)
  near(top(19,8.8),54.4)
  near(top(6.1,26.1),54.54)
  assert.ok(top(14.45,26.68)>59.5)
  near(top(11.1,0.25),49.95)
  assert.equal(top(18,18),undefined)
  assert.equal(top(9,-1),undefined)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
