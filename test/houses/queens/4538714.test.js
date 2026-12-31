import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4538714.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4832-6158')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4538714))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4538714 + 1), undefined)
match(feature, rings, 4538714)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('4538714: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('three pitches, plant and lower west roof above 149th Street', () => {
  near(top(20, 40), 27.104)
  near(top(10, 20), 11.72)
  near(top(10, 70), 10.8)
  near(top(31, 45), 32.48)
  near(top(6, 30), 6.7)
  near(top(2, 37), 4.68)
})

test('west portal returns, stair risers, recessed gate and classroom strip', () => {
  const west = (s, y) => hit(-3, y, 42.3 - s, 1, 0, 0)
  near(west(1.1, 1.13).distance, 1.8)
  near(west(5.04, 1.9).distance, 8.14)
  near(west(5, 0.25).distance, 2.1)
  near(west(5.23, 0.64).distance, 3)
  near(west(5.5, 3.27).distance, 1.71)
  assert.equal(west(5, 9.96).kind, 9.375)
})

test('149th Street: pale returns flank inset windows below the continuous strip', () => {
  const west = (s, y) => hit(-3, y, 42.3 - s, 1, 0, 0)
  for (let i = 0; i < 5; i++) {
    const center = -1.3 + 2.04 * i
    const pane = west(center, 6.42)
    assert.equal(pane.kind, 9.375)
    near(pane.distance - west(center + 0.8, 6.42).distance, 0.16)
    near(pane.distance - west(center, 7.34).distance, 0.21)
    for (const side of [-0.8, 0.8]) near(west(center + side, 7.12).distance, 16.98)
  }
  // The divider in the broad light ends before the narrow dark panel.
  near(west(-1.3, 9.71).distance, 17.1)
  near(west(-0.4, 9.71).distance, 17.21)
  near(west(-1.3, 10.8).distance, 17.3)
})

test('both entrance piers: pale caps slope back above the lip', () => {
  for (const s of [1.1, 8.5]) {
    const depth = y => hit(-3, y, 42.3 - s, 1, 0, 0).distance
    near(depth(0.72), 1.7)
    near(depth(0.9) - depth(0.82), 0.05)
  }
})
