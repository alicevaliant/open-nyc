import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3137508.js'
import spec from '../surveys/3137508.json' with { type: 'json' }

test('only the matched building part selects the 3137508 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3137508))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3137508 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3137508), undefined)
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

test('15th Avenue: deeply stepped fanlight above paired arches and panelled doors', () => {
  const c = 12.42
  for (const x of [c - 1.96, c, c + 1.96]) {
    for (const s of [-1, 1]) {
      near(hit(x + 0.41*s, 3.43, -5).d, 1.155)
      near(hit(x + 0.418*s, 7.62, -5).d, 0.88)
    }
  }
  const light = hit(c, 10.48, -5)
  assert.equal(light.kind, 9.375)
  near(light.d, 0.69)
  assert.ok(hit(c, 14.28, -5).d < -0.13)
  near(top(c + 0.5, -3.1), 1.61 * 3 / 11)
  near(top(c + 0.5, -0.42), 1.958)
  assert.equal(top(c, -4), undefined)
})

test('an intersecting cross vault and sphere rise above the corner flats', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  near(top(12.58, 17.48), 25.08)
  near(top(12.46, 2.8), 18.8)
  near(top(12.46, 31), 18.8)
  near(top(1, 17.48), 18.8)
  near(top(3, 4), 15)
  near(top(12.42, 0.03), 19.18)
  assert.ok(top(20.4, 17.48) > 22)
  assert.equal(top(4, 32), undefined)
})
