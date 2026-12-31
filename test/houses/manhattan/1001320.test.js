import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, loadHouseTile, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1001320.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001320))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001320)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Fulton and Front: both glass runs, curved corner, canopy and split roof', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < 13; i++) {
    const x = (i + 0.5) * 23.55 / 13
    for (const y of [2, 6.5, 10, 14]) near(front(x, y).kind, 9.375)
    near(front(x, 8.7).z, 0)
    near(top(x, -1.5).y, 4.63)
  }
  for (let i = 0; i < 8; i++) {
    near(probe([30, 10, -1.55 - (i + 0.5) * 14.03 / 8], [-1,0,0]).kind, 9.375)
  }
  const turn = front(24.5, 14)
  assert.ok(turn.z < -0.25 && turn.z > -0.45)
  near(turn.kind, 9.375)
  near(top(11, 3).y, 15.65)
  near(top(-3, 12).y, 17.53)
  assert.equal(top(11, 12), undefined)
})

test('Fulton ribbons: paired recessed stiles stop at the round corner under the double crown', () => {
  for (const y of [6.5, 10, 14]) {
    for (let i = 0; i < 13; i++) {
      const bay = t => front((i + t) * 23.55 / 13, y)
      for (const t of [0.1, 0.5, 0.9]) {
        near(bay(t).kind, 9.375)
        near(bay(t).z, -0.07)
      }
      for (const t of [0.2, 0.8]) near(bay(t).z, -0.015)
    }
    for (let i = 0; i < 8; i++) {
      const bay = t => probe([30, y, -1.55 - (i + t) * 14.03 / 8], [-1, 0, 0])
      for (const t of [0.1, 0.5, 0.9]) near(bay(t).kind, 9.375)
      for (const t of [0.2, 0.8]) {
        near(bay(t).kind, 0)
        assert.ok(bay(t).x > bay(0.5).x + 0.05)
      }
    }
    for (const x of [24, 24.5, 24.9]) near(front(x, y).kind, 9.375)
  }
  for (const y of [15.8, 16.3]) near(front(19, y).z, 0.27)
  near(front(19, 16).z, 0)
})

test('only the exact western tile clip is suppressed in Illustrated', () => {
  const clip = studiesFor('4823,6160')
  const west = loadHouseTile('4823-6160')
  const f = [...features(west.building)].find(f => f.id === spec.feature)
  const draws = f.loadGeometry().map(r => clip(f, [r], spec.bin)).filter(Boolean)
  assert.equal(draws.length, 1)
  const m = new Batch()
  draws[0](m)
  assert.equal(m.indices.length, 0)
})
