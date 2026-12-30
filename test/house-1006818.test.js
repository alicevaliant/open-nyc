import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006818.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1006818)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1006818 has a bounded mesh without collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.2 && p.y > -1.3)
  assertTriangleAreas(points, index, 1e-9)
})

test('church preserves the open portico, nave ridge, stepped tower and lower rear wing', () => {
  for (const x of [0.28, 0.91, 4.77, 6.62, 10.91, 12.77, 16.79, 17.42]) {
    assert.ok(front(x, 2.8).z > -0.1)
  }
  assert.ok(front(9, 2.8).z < -3)
  near(front(9, 5.6).z, 0.1)
  near(front(9.1, 29.93).z, -5.38)
  near(top(9.1, 7).y, 43.6)
  assert.ok(Math.abs(top(9.13, 20).y - 17) < 0.05)
  assert.ok(Math.abs(top(15, 20).y - 13.5) < 0.1)
  near(top(14, 38).y, 13.1)
})
