import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1023163.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1023163)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('125 West 53rd: recessed Sixth Avenue base, glass grids alternating with stone and projecting lamps', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  near(front(18, 1.7).z, -1.18)
  near(front(18, 4.8).z, 0.14)
  for (const x of [18, 42]) {
    for (let i = 0; i < 8; i++) {
      const y = 5.84 + i * (18.67 - 5.84) / 8
      if (i) near(front(x, y).z, 0.085)
      assert.equal(front(x, y + 0.7).kind, 9.375)
    }
  }
  near(front(31, 12.2).z, 0.025)
  for (const y of [4.8, 19]) assert.ok(front(24.47, y).z > 0.6)
})

test('Sixth Avenue: stone slab joints shift half a module across the tall middle panel', () => {
  // Four joints between five slabs, including two narrow ends, above and below.
  for (const x of [27.43, 29.39, 31.36, 33.33]) {
    for (const y of [7, 17]) {
      near(front(x, y).z, 0)
      near(front(x - 0.12, y).z, 0.025)
      near(front(x + 0.12, y).z, 0.025)
    }
    near(front(x, 12).z, 0.025)
  }
  for (const x of [28.41, 30.38, 32.35]) near(front(x, 12).z, 0)
  near(front(30, 18.2).z, 0.025)
  near(front(30, 18.3).z, -0.08)
  near(front(30, 18.6).z, 0.125)
  near(front(24.47, 17.07).z, 0.09)
  near(front(24.47, 17.2).z, 0.12)
})

test('podium remains beneath the separate tower and keeps the measured stepped roof groups', () => {
  near(top(56, 95).y, 20.15)
  near(top(42, 66).y, 20.7)
  near(top(11, 16).y, 26)
  near(top(5, 101).y, 23.36)
  near(top(51, 58).y, 27.46)
  near(top(55, 58).y, 29.46)
  assert.ok(points.every(p => p.y < 30))
})
