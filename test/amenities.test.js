import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { furnish } from '../src/amenities.js'

const kinds = [
  'fountainA',
  'fountainB',
  'fountainC',
  'fountainD',
  'fountain',
  'fountain2',
  'bottle1',
  'bottle2',
  'bottle3',
  'dog2',
  'dog3',
  'bin',
  'bench',
  'backless',
]
const flat = () => 0

function fixture(kind, angle = 0) {
  const m = new Batch()
  furnish(m, [[0, 0, kind, angle, 'B032']], flat)
  return m.pack()
}

test('each park fixture appends a small finite detail mesh, not building geometry', () => {
  for (const kind of kinds) {
    const m = new Batch()
    m.vertex(0, 0, 0, 0)
    furnish(m, [[2456.9, 2448.4, kind, 1.421, 'B032']], () => 7)
    const { position, index, detail, tint, buildings } = m.pack()
    assert.ok(index.length > 0 && index.length < 90 * 3, kind)
    assert.ok(
      index.every((i) => i > 0 && i * 3 < position.length),
      kind,
    )
    assert.equal(buildings.length, 0)
    assert.equal(position.length, tint.length)
    assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0)))
    for (let i = 3; i < position.length; i += 3) {
      assert.ok(Math.hypot(position[i] - 2456.9, position[i + 2] - 2448.4) < 1.2, kind)
      assert.ok(position[i + 1] > 6.88 && position[i + 1] < 8.55, kind)
    }
  }
})

test('bench axes follow the park edge and the back tilts away from local +z', () => {
  const { position } = fixture('bench')
  const turned = fixture('bench', Math.PI / 2).position
  let hasBack = false
  for (let i = 0; i < position.length; i += 3) {
    assert.ok(Math.abs(turned[i] + position[i + 2]) < 0.0001)
    assert.ok(Math.abs(turned[i + 2] - position[i]) < 0.0001)
    if (position[i + 1] > 0.8) {
      hasBack = true
      assert.ok(position[i + 2] < 0)
    }
  }
  assert.ok(hasBack)
  assert.ok(fixture('backless').position.every((v, i) => i % 3 !== 1 || v < 0.6))
})

test('reject blocked centers, rotated overhangs and abrupt grades before emitting any faces', () => {
  const m = new Batch()
  const rows = [[0, 0, 'bench', Math.PI / 2, 'B032']]
  furnish(m, rows, (x, z) => (x === 0 && z === 0 ? null : 0))
  furnish(m, rows, (x, z) => (z > 1 ? null : 0))
  furnish(m, rows, (x, z) => z * 0.25)
  furnish(m, rows, (x, z) => (z > 1 ? -1.19 : -1.29))
  furnish(m, rows, () => NaN)
  furnish(m, null, flat)
  furnish(m, [null, [], [0, 0, 'unknown', 0], [0, 0, 'bin', NaN]], flat)
  assert.equal(m.pos.length, 0)
  assert.equal(m.indices.length, 0)
  furnish(m, rows, (x, z) => z * 0.03)
  assert.ok(m.indices.length)
})

test('a bottle filler at a park path seam retains the high and low side bowls', () => {
  const m = new Batch()
  furnish(m, [[0, 0, 'bottle3', 0, 'M211B']], (x) => (x > 0 ? -1.2 : -1.29))
  const heights = (side) =>
    m.pos.filter((_, i) => i % 3 === 1 && side(m.pos[i - 1])).map((h) => h + 1.29)
  const high = Math.max(...heights((x) => x < -0.2))
  const low = Math.max(...heights((x) => x > 0.2))
  const filler = Math.max(...heights((x) => Math.abs(x) < 0.2))
  assert.ok(low > 0.75 && high > low + 0.12 && filler > high + 0.3)
})

test('dense tiles bound ground probes and spread fixture geometry across the tile', () => {
  const m = new Batch()
  const points = Array.from({ length: 512 }, (_, i) => [i * 3, 0, 'bin', 0, 'B032'])
  let probes = 0
  furnish(m, points, () => {
    probes++
    return 0
  })
  assert.ok(probes <= 128 * 5)
  assert.equal(m.indices.length, 128 * fixture('bin').index.length)
  const xs = m.pos.filter((_, i) => i % 3 === 0)
  assert.ok(Math.min(...xs) < 12 && Math.max(...xs) > 1520)
})
