import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3104423.js'
import spec from '../surveys/3104423.json' with { type: 'json' }

test('only the matched building part selects the 3104423 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3104423))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3104423 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3104423), undefined)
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

test('a shallow canopy precedes the steep roof, cross gable, counterpitch and long rear fall', () => {
  near(top(1, 1), 6.923)
  near(top(1, 3), 7.966)
  near(top(2.92, 2.7), 8.71)
  near(top(1, 3.75), 8.708)
  near(top(1, 4.5), 8.158)
  near(top(-1, 18), 7.771)
  assert.equal(top(-1, 12), undefined)
})

test('glazing sits behind the triple sash and grille, with an open balcony above', () => {
  for (const x of [1.06, 1.91, 2.79]) {
    const p = hit(x, 2.41, -3)
    near(p.d, 0.107)
    assert.equal(p.kind, 9.375)
  }
  near(hit(4.75, 2.33, -3).d, 0.123)
  near(hit(3.47, 3.13, -3).d, -0.04)
  for (const x of [2.34, 3.1, 3.87]) near(hit(x, 5.82, -3).d, 2.257)
  near(hit(3.15, 5.21, -3).d, -0.049)
})

test('walk-up stops short of the sidewalk; brick posts carry separate finials', () => {
  near(top(4.4, -0.54), 1.47)
  near(top(4.4, -1.25), 0.924)
  near(top(4.4, -2.15), 0.196)
  near(top(3.57, -2.417), 1.984)
  near(top(5.67, -2.417), 1.984)
  for (const p of points) assert.ok(p.z > -2.65 && p.z < 20 && p.y < 8.72)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
