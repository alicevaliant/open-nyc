import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1014131.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Emunath Israel: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1014131)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('Emunath Israel: packed triangles remain finite, bounded and non-degenerate', () => {
  assert.ok(index.length < 3 * 9000)
  for (const { x, y, z } of points) assert.ok(x > -0.08 && x < 15.09 && y > -1.21 && y < 18.02 && z > -0.53 && z < 25.55)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Emunath Israel: two cross slopes meet behind the four projecting caps', () => {
  for (const d of [1.1, 12, 23.8]) {
    near(top(2, d), 12.9, 0.012)
    near(top(7.744, d), 17.996)
    near(top(12, d), 14.25, 0.012)
  }
  for (const x of [0.41, 4.02, 11.53, 14.61]) near(top(x, 0.08), 15.772)
  near(top(1.36, 0.187), 15.216)
  near(top(2, 0.187), 14.561)
  assert.equal(top(8, 25.65), undefined)
})

test('Emunath Israel: leaded lights behind three independent arched reveals', () => {
  for (const x of [2.1, 7.355, 13.175]) {
    const crown = x === 7.355 ? 12.48 : 10.24
    const glass = hit(x + 0.11, crown - 0.202, -1)
    near(glass.d, 0.212)
    near(glass.kind, 9.375)
    near(hit(x, crown + 0.15, -1).d, -0.086)
    near(hit(x, crown + 0.427, -1).d, 0)
  }
  near(hit(7.85, 5.21, -1).d, 0.067)
  near(hit(4.02, 9, -1).d, -0.341)
  near(hit(4.02, 11, -1).d, -0.177)
})

test('Emunath Israel: brass foot plates, threshold and lower barred openings', () => {
  near(hit(7.355, 0.21, -1).d, 0.228)
  near(hit(7.355, 0.08, -1).d, -0.329)
  near(hit(7.355, 1.2, -1).d, 0.257)
  for (const x of [2.229, 13.243]) near(hit(x, 1.281, -1).d, 0.033)
})

test('Emunath Israel: undercut hood lips return to six tapered spring stops', () => {
  for (const [x, r, spring] of [[2.1, 0.616, 9.624], [7.355, 1.32, 11.16], [13.175, 0.616, 9.624]]) {
    near(hit(x, spring + r + 0.236, -1).d, -0.14)
    for (const side of [-1, 1]) {
      const stop = x + side * (r + 0.14)
      near(hit(stop, spring - 0.035, -1).d, -0.157)
      near(hit(stop, spring - 0.17, -1).d, -0.095)
      near(hit(stop + side * 0.08, spring - 0.17, -1).d, 0)
    }
  }
})

test('Emunath Israel: raised supporters and hooked tails leave the plaque exposed in between', () => {
  for (const side of [-1, 1]) {
    const depth = (u, h) => hit(7.355 + side * u, h, -1).d
    near(depth(0.63, 3.79), -0.203)
    near(depth(0.75, 3.53), -0.179)
    near(depth(0.52, 3.31), -0.062)
    near(depth(1.06, 3.64), -0.147)
    near(depth(0.94, 3.55), -0.062)
  }
})
