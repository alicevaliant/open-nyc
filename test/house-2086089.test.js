import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2086089.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 2086089)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('2086089 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 1.8 && p.y > -0.7)
  assertTriangleAreas(points, index, 1e-9)
})

test('Dodge House: divided openings and dormer align with the stepped north view', () => {
  const { matrix, checks } = spec.sources[0].projection
  for (const [x, d, h, u, v] of checks) {
    const [p, q, r] = matrix.map(([a, b, c, t]) => a * x + b * d + c * h + t)
    assert.ok(Math.hypot(p / r - u, q / r - v) < 5)
  }
  for (const [x, h, depth] of [[2.3, 3.3, 0.26], [10.64, 6.53, 3.26], [14.32, 6.6, 3.26],
    [18.34, 6.62, 3.26], [19, 10.1, 3.26], [11.71, 10.13, 3.69]]) {
    near(front(x, h).kind, 9.375)
    near(front(x, h).z, -depth)
  }
  near(front(14.46, 3.94).z, 0.327)
  near(front(14.46, 3.16).z, -3.39)
  near(front(9.95, 2.92).z, 0.112)
  near(front(18, 3.08).z, -3.26)
})

test('Dodge House: pitched ridge, central cap, stack, low veranda and stair', () => {
  near(top(3.7, 2).y, 13.48)
  near(top(8, 8).y, 13.48)
  near(top(18.69, 10.82).y, 15.895)
  near(top(10.2, 1.5).y, 5.295)
  near(top(14.5, -1.58).y, 1 / 6)
})
