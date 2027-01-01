import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1022665.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1022665)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1022665 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
  const faces = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const key = Array.from(index.subarray(i, i + 3), j => points[j].toArray().join(',')).sort().join(';')
    assert.ok(!faces.has(key), `Duplicate face ${i / 3}`)
    faces.add(key)
  }
})

test('W 46th: two shoulder decks, ridge, apse and spire', () => {
  for (const [x, d, h] of [[4, 6, 17.35], [34, 6, 17.41], [4, 22, 21.19], [34, 14, 20.68],
    [20.95, 15, 34.83], [21, 39.65, 44.63], [9, 49, 15.06]]) near(top(x, d).y, h)
  assert.ok(top(21, 50).y > 27 && top(21, 50).y < 31)
})

test('W 46th: recessed rose and gable lights, split portal and stairs', () => {
  near(front(20.8, 19.5).kind, 9.375)
  near(front(20.9, 29.38).kind, 9.375)
  assert.ok(front(20.95, 2.5).z > front(22, 2.5).z)
  near(top(21.5, -1.33).y, 0.16)
})

test('W 46th: the rose spokes and scallops return to the glazing', () => {
  // At a depth midway between stone and glass, neither ray should pass through.
  const down = (x, y) => probe([x, y, 0.23], [0, -1, 0])
  near(front(22.95, 19.4).z, 0.14)
  assert.ok(front(22.95, 19.24).z > 0.28)
  near(down(22.95, 19.38).y, 19.356)
  near(down(23.95, 20.2).y, 19.73)
})

test('W 46th: three reliefs stand on separate pedestals, both high pinnacles admit light', () => {
  for (const x of [19.68, 20.95, 22.22]) {
    assert.ok(front(x, 13.35).z > front(x + 0.21, 13.35).z + 0.14)
    assert.ok(front(x + 0.3, 12.7).z > front(x, 13.35).z)
  }
  for (const x of [14.1, 27.8]) {
    assert.ok(front(x, 30.1).z > 0.7)
    assert.equal(front(x + 0.3, 30.1), undefined)
    assert.ok(front(x + 0.3, 28))
  }
})

test('W 46th: rounded portal shafts, sculptural pier and three tympanum tiers', () => {
  for (const side of [-1, 1]) {
    const x = 20.95 + side * 2.87
    assert.ok(front(x, 3.7).z > front(x + side * 0.1, 3.7).z + 0.07)
  }
  assert.ok(front(20.95, 3.62).z > front(20.95, 3.11).z + 0.07)
  for (const y of [5.19, 6.16, 7.13]) {
    const lip = probe([21.51, y - 0.2, 0.67], [0, 1, 0])
    near(lip.y, y - 0.08)
  }
})
