import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1017084.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1017084)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4 Park Avenue: only one packed podium, upper parts left in place', () => {
  assert.ok(index.length > 0 && index.length < 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(points.every(p => p.y < 15.69))
  near(top(18, 8).y, 12.56)
  near(top(41, 5).y, 12.56)
  for (const x of [6, 29, 51]) near(top(x, 7).y, 15.68)
  for (const key of ['4824,6158', '4825,6158', '4824,6157', '4825,6157']) {
    const map = loadHouseTile(key.replace(',', '-'))
    const select = studiesFor(key)
    const part = [...features(map.building)].find(f => f.id === 2652748622)
    const batch = new Batch()
    select(part, part.loadGeometry(), 1017084)(batch)
    assert.equal(batch.indices.length, key === '4824,6158' ? index.length : 0)
    const upper = [...features(map.building)].find(f => f.id === 2872409332)
    assert.equal(select(upper, upper.loadGeometry(), 1017084), undefined)
  }
})

test('Park Avenue glass behind stone piers, two courses of individually framed lights and projecting drip', () => {
  for (const x of [28.99, 33.39, 42.55, 47.43]) near(front(x, 7.4).z, -0.21)
  for (const x of [26.78, 35.58, 40.22, 49.96]) near(front(x, 7.4).z, 0.07)
  near(front(34, 7.4).z, -0.08)
  near(front(34, 10).z, 0.43)
  for (const x of [25.43, 29.17, 32.95, 48.25, 52.2, 56.1]) {
    for (const y of [11, 14]) {
      near(front(x + 0.4, y).z, -0.13)
      near(front(x + 0.89, y).z, 0.15)
    }
  }
})

test('4 Park Avenue: south railing pitch and scoop, pair of cut-in lights on the return', () => {
  // Seven pale stems in the 500 px reading; their centers, not the shoulder posts.
  const [[a, b, c], , [g, h, k]] = spec.fit.homography
  for (let i = 0; i < 7; i++) {
    const x = 17.76 + 0.36 * i
    const stem = front(x, 10.76)
    assert.ok(stem.z > 0.085 && stem.z < 0.11)
    const px = (a * stem.x + b * stem.y + c) / (g * stem.x + h * stem.y + k)
    assert.ok(Math.abs(px - (87 + 3 * i)) < 1)
    near(front(x + 0.18, 10.76).z, -0.34)
  }
  near(front(17.58, 10.76).z, -0.34)
  near(front(21.34, 11.24).z, 0.17)
  near(front(21.34, 11.02).z, 0)
  const side = d => probe([18, 14, -d], [-1, 0, 0])
  for (const d of [2.1, 5.6]) {
    near(side(d).x, 15.21)
    near(side(d).kind, 9.375)
  }
  near(side(4).x, 15.39)
})

test('4 Park Avenue: upper podium heads project beyond the surrounds', () => {
  for (const x of [7.48, 29.17, 52.2]) {
    near(front(x, 15.56).z, 0.07)
    near(front(x + 0.21, 15.56).z, 0.18)
    near(front(x, 13.93).z, -0.05)
  }
})
