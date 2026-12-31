import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1006818.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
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

test('paired porch lights sit behind returned arches and four projecting fascia breaks', () => {
  // Top moulding over the paired shafts steps back across each open bay.
  for (const x of [0.6, 5.7, 11.84, 17.1]) near(front(x, 6.08).z, 0.5)
  for (const x of [3, 8.85, 14.7]) near(front(x, 6.08).z, 0.28)
  for (const x of [5.695, 11.843]) {
    near(front(x, 4.55).z, -0.17) // inset glass above the flower
    near(front(x, 4.98).z, 0.1) // projecting key
    for (const side of [-1, 1]) {
      near(front(x + side * 0.51, 3.6).z, -0.19)
      near(front(x + side * 0.59, 3.6).z, -0.04)
    }
  }
  // Only the left-hand light has a second bloom.
  near(front(5.59, 2.95).z, -0.06)
  assert.ok(front(11.84, 2.95).z < -0.1)
})
