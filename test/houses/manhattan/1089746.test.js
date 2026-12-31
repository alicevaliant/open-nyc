import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1089746.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1089746))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1089746)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 190, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1089746: exact tile dispatch and mesh bounds', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('161 Front: paired narrow and triple lights below the separate tower', () => {
  assert.equal(match({ ...feature, id: 12245931062 }, rings, spec.bin), undefined)
  near(top(4, 3).y, 25.87)
  near(top(4, 1.4).y, 26.52)
  assert.equal(top(4, 7), undefined)
  for (let i = 0; i < 8; i++) {
    const y = 24.6 - 2.61 * i
    for (const x of [2, 3.44, 6, 7, 8.5]) {
      near(front(x, y).z, -1.46)
      assert.ok(front(x, y).kind > 9.125)
    }
    for (const x of [2.91, 6.67, 7.87]) near(front(x, y).z, -1.29)
    near(front(4.4, y).z, -1.3)
    near(front(2, y + 0.87).z, -1.26)
  }
  // Lower sill corners were not in the fit. Compare on the cladding plane.
  for (const [x, u, v] of [[1.53, 103.5, 642], [9.18, 372, 631.5]]) {
    const y = spec.fit.firstHead - 6 * spec.fit.pitch - 2.12
    const z = -0.141012 * x + 0.721321 * y + 11.7594
    const px = (538.331 * x + 189.519 * y - 507.991) / z
    const py = (-119.784 * x - 163.825 * y + 12347.25) / z
    assert.ok(Math.hypot(px - u, py - v) < 5)
  }
})

test('161 Front: perimeter stiles and a recessed joint only over the outer right division', () => {
  for (let i = 0; i < 7; i++) {
    const y = 24.6 - 2.61 * i
    for (const x of [1.56, 3.74, 5.57, 9.07, 9.15]) near(front(x, y).z, -1.305)
    for (const x of [1.64, 3.67, 5.64, 9.01]) near(front(x, y).z, -1.46)
    // The broad divider lies at x ≈ 267 in the 90 px/m rectification.
    for (const x of [261, 273]) near(front(x / 90, y).z, -1.29)
    near(front(7.87, y + 0.95).z, -1.285)
    for (const x of [6.68, 7.83, 7.91]) near(front(x, y + 0.95).z, -1.26)
  }
})
