import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1087728.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1087728)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1087728 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('985 Park Avenue: five held-out balcony plates and recessed glass', () => {
  for (const [x, y, u, v] of spec.sources[0].marksPx.check) {
    const point = front(x, y)
    near(point.z, 0.58)
    const [a, b, w] = spec.fit.projection.map(([i, j, k]) => i * point.x + j * point.y + k)
    assert.ok(Math.hypot(a / w - u, b / w - v) < 2.3)
    near(front(1.62, y + 1.1).z, -0.115)
    near(front(3.52, y + 1.13).z, 0.51)
  }
  near(front(4, 1.5).z, -0.405)
  near(top(4.4, -1).y, 3.38)
})

test('985 Park Avenue: mirrored outer stiles and centre stile stand proud of the lower rail', () => {
  // The three dark uprights between the second and third clear balcony plates.
  for (const [x, u, v] of [[1.77, 229, 311], [3.85, 255, 315], [5.93, 281, 318]]) {
    const point = front(x, 19.5)
    near(point.z, -0.012)
    const [a, b, w] = spec.fit.projection.map(([i, j, k]) => i * point.x + j * point.y + k)
    assert.ok(Math.hypot(a / w - u, b / w - v) < 2)
  }
  near(front(2.16, 19.5).z, -0.084) // thinner inner muntin
  near(front(1.55, 19.02).z, -0.034) // bottom quarter rail
  near(front(1.55, 19.5).z, -0.115)
})

test('985 Park Avenue: front parapet, terrace, upper shoulders and rear cap', () => {
  for (const [x, d, h] of [[2, 0.2, 46.5], [2, 1, 45.34], [3, 8, 48.26], [6, 8, 50.96], [4, 16, 52.09]])
    near(top(x, d).y, h)
})
