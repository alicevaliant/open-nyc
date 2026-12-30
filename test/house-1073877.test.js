import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1073877.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1073877)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 54, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1073877 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Yorkville: portal and rose controls in the oblique front photograph', () => {
  const project = (x, y) => {
    const [u, v, w] = spec.fit.projection.map(([a, b, c]) => a * x + b * y + c)
    return [u / w, v / w]
  }
  for (const [x, y, u, v] of [[8.25, 5.95, 94, 502], [25.25, 5.95, 353, 424],
    [16.75, 17.55, 204, 203], [16.75, 10.45, 203, 368], [16.75, 14, 206, 279]]) {
    const [s, t] = project(x, y)
    assert.ok(Math.hypot(s - u, t - v) < 10)
    assert.ok(front(x, y).z > 0.025)
  }
  for (const x of spec.fit.axes) {
    near(front(x + 0.36, 1.61).z, 0.115)
    near(probe([x, 2, 0.28], [0, -1, 0]).y, 1.12)
    near(top(x, -1.93).y, 0.16)
  }
})

test('Yorkville: raised ridge, two lower aisles, copper dome and lantern', () => {
  for (const [x, h] of [[5.04, 9.28], [10, 18.06], [16.78, 23.94], [23.44, 17.89], [28.18, 9.5]]) {
    assert.ok(Math.abs(top(x + (x >= 23 ? -0.01 : 0.01), 14).y - h) < 0.02)
  }
  assert.ok(top(3.55, 4.17).y > 43)
  assert.ok(top(5.7, 4.17).y > 38)
  assert.equal(top(2.3, 13), undefined)
})
