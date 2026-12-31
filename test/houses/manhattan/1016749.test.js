import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1016749.json' with { type: 'json' }

const { tile, match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1016749)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 180, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('41 Madison: tower and lower map wing are not conflated', () => {
  const wing = [...features(tile.building)].find(f => f.id === 2634800372)
  assert.equal(match(wing, wing.loadGeometry(), spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(10, 4).y, 171.84)
  near(top(11, 18).y, 166.99)
  near(top(16, 37).y, 174.61)
})

test('Madison end: seven fins, split lights, dark belt and crown', () => {
  const pitch = (18.639 - 0.64) / 6
  for (let i = 0; i <= 6; i++) {
    const x = 0.32 + pitch * i
    near(front(x, 89.4).z, 0.34)
    if (i === 6) continue
    near(front(x + pitch / 2, 89.4).z, 0.19)
    for (let j = 0; j < 31; j++) {
      const y = 40.04 + j * 3.94
      assert.equal(front(x + 0.8, y + 2).kind, 9.375)
      assert.equal(front(x + 0.8, y + 0.4).kind, 0)
    }
    assert.equal(front(x + 0.8, 38).kind, 0)
    assert.equal(front(x + 0.8, 169).kind, 0)
  }
})

test('paired lights have three tiers and stop at projecting spandrels on both visible faces', () => {
  const north = (depth, y) => probe([-3, y, -depth], [1, 0, 0])
  for (const row of [0, 12, 29]) {
    const y = 40.04 + row * 3.94
    for (const offset of [1.8, 2.65, 3.5]) {
      assert.equal(front(1.1, y + offset).kind, 9.375)
      assert.equal(north(1.4, y + offset).kind, 9.375)
    }
    for (const offset of [2.22, 3.08]) {
      near(front(1.1, y + offset).z, 0.153)
      near(north(1.4, y + offset).x, -0.153)
    }
    near(front(1.82, y + 1).z, 0.23)
    near(front(1.82, y + 2).z, 0.19)
    near(north(2.17, y + 1).x, -0.23)
    near(north(2.17, y + 2).x, -0.19)
    const reveal = [1.1, y + 2, 0.21]
    near(probe(reveal, [0, -1, 0]).y, y + 1.36)
    near(probe(reveal, [0, 1, 0]).y, y + 3.94)
  }
})
