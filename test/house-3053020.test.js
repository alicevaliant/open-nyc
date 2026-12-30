import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3053020.js'
import spec from '../surveys/3053020.json' with { type: 'json' }

test('only the matched building part selects the 3053020 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3053020))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3053020 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3053020), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 120, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Nostrand lower arches, portico and central pair keep distinct depths', () => {
  for (const x of [1.25, 3.83, 6.47, 17.52, 20.29, 22.94]) {
    assert.equal(hit(x, 6.3, -5).kind, 9.375)
    near(hit(x, 6.3, -5).d, -0.06)
  }
  near(hit(3.03, 6.23, -5).d, -0.2)
  near(hit(12.15, 7.5, -5).d, -2.59)
  for (const x of [11.42, 12.89]) near(hit(x, 15, -5).d, -0.87)
})

test('Girls High School intersecting roofs and spire', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(5, 3), 19 + (2.28 * 3.29) / 6.71)
  near(top(12.7, 20), 22.45)
  near(top(12.2, 3.1), 39.92)
  near(top(28.7, 5), 26.37)
  near(top(38, 16), 26.14)
  assert.equal(top(28, 19), undefined)
})
