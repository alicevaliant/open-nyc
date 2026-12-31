import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3033033.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 3033033)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('BIN 3033033 has finite, nondegenerate packed surfaces within budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'collapsed face')
})

test('770 Eastern Parkway: two wings, recessed entrance and oriel, paired upper sashes', () => {
  near(front(8.35, 13.3).z, 1)
  near(front(18.38, 13.55).z, 1)
  near(front(12.72, 12.7).z, -0.28)
  near(front(12.62, 6.12).z, 0.73)
  near(front(12.62, 1.8).z, -0.122)
  for (const x of [7.7, 18.05]) {
    for (const offset of [-0.873, 0, 0.873]) assert.equal(front(x + offset, 9.29).kind, 9.375)
    near(front(x, 8.45).z, 1.229)
  }
  near(top(12.45, -1.31).y, 0.64)
  assert.equal(top(12.45, -2.5), undefined)
})

test('770: oriel has paired lower lights, one upper light and a stepped projecting support', () => {
  const x = 12.62
  for (const sign of [-1, 1]) {
    const lower = front(x + sign * 0.34, 5.51)
    assert.equal(lower.kind, 9.375)
    near(lower.z, 0.645)
    const cheek = front(x + sign * 0.9, 5.51)
    assert.equal(cheek.kind, 9.375)
    assert.ok(cheek.z > 0 && cheek.z < lower.z)
  }
  near(front(x, 5.51).z, 0.73) // mullion
  near(front(x, 6.3).z, 0.73) // transom
  assert.equal(front(x, 6.57).kind, 9.375)
  near(front(x, 6.57).z, 0.645)
  near(front(x, 6.78).z, 0.665) // dark leading ahead of the glass
  near(front(x, 3.41).z, 0.08) // stone hood above the door
  near(front(x, 3.87).z, 0.023)
  near(front(x, 4.26).z, 0.427)
  near(front(x, 4.97).z, 0.791)
})

test('770: ridge, high return and distinct east and rear roofs', () => {
  for (const [x, d, y] of [[8, 1.6, 13.08], [11.5, 5, 14.85], [12, 8, 13.94], [17, 9, 11.1],
    [14, 20, 7.53], [5, 21, 4.5], [3, 4, 8.08], [22, 6.7, 4.17]]) near(top(x, d).y, y)
})
