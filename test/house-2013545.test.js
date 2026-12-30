import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2013545.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 2013545)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('2013545 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 4.23 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('2013545: cross, open canopy, sloping roof and fence are separate from the brick face', () => {
  near(top(5.94, .1).y, 4.97)
  near(front(5.61, 4.5).z, .018)
  assert.equal(front(5.61, 4.33), undefined)
  near(top(5.94, 2.8).y, 5.58)
  near(top(5.94, 12).y, 3.66)
  near(top(5.94, 42).y, 3.1425)
  near(front(5.4, 2.42).z, .108)
  near(front(5.94, 1.43, 5).z, 3.91)
  near(top(5.94, -3.91).y, .112)
})
