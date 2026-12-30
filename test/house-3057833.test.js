import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3057833.js'
import spec from '../surveys/3057833.json' with { type: 'json' }

test('only the matched building part selects the 3057833 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3057833))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3057833 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3057833), undefined)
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

test('four pairs below the porch and the tall centered arch pair are set behind the trim', () => {
  for (const l of [0.48, 3, 7.6, 10.04]) {
    for (const x of [l + 0.53, l + 1.55]) {
      const light = hit(x, 3.12, -4)
      assert.equal(light.kind, 9.375)
      near(light.d, 0.124)
      near(hit(x, 4.17, -4).d, 0.124)
    }
    near(hit(l + 1.04, 3.12, -4).d, -0.048)
  }
  for (const x of [5.87, 6.83]) near(hit(x, 8.15, 0).d, 2.494)
  near(hit(6.35, 7.6, 0).d, 2.321)
  near(hit(6.22, 9.4, 0).d, 2.48)
  near(hit(6.54, 4.27, -1).d, 0.124)
  near(hit(5.93, 3.34, -1).d, 0.124)
  near(hit(6.75, 3.34, -1).d, 0.124)
})

test('laser section from low porch through pediment, cupola, stacks and rear steps', () => {
  near(top(1.4, 0.63), 5.9)
  near(top(6.36, 2.25), 11.18)
  near(top(3.36, 2.25), 10.507)
  near(top(2.05, 7), 10.564)
  near(top(5.9, 10), 13.36)
  near(top(0.16, 9.26), 12.07)
  near(top(5.66, 16.07), 12.51)
  near(top(4.77, 18.84), 10.935)
  near(top(4.77, 21.5), 5.98)
  near(top(8.96, 21.5), 8.63)
  assert.equal(top(5.36, 22.7), undefined)
})

test('the granite approach reaches grade without extending into the public walk', () => {
  near(top(6.35, -0.44), 2.01)
  near(top(6.35, -1.15), 1.458)
  near(top(6.35, -2.87), 0.17)
  for (const p of points) {
    assert.ok(p.y < 13.37 && p.y > -0.45 && p.z > -3.01)
    if (p.z < -0.3) assert.ok(p.x > 5.3 && p.x < 7.4 && p.y < 3)
  }
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
