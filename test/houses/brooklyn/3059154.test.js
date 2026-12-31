import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3059154.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const select = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature &&
  f.loadGeometry().some((r) => select(f, [r], spec.bin)))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Queen of All Saints Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 3059154)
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
const top = (x, d) => hit(x, 100, d, true)?.y

test('Lafayette Avenue: hip, raised crossing, drifting nave ridge and low annex', () => {
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
  near(top(9, 8.55), 33.1)
  near(top(13.5, 9), 34.46)
  near(top(13.57, 30), 33.19)
  near(top(10, 30), 26.98, 0.025)
  near(top(4, 57), 12.43)
  assert.equal(top(4, 43), undefined)
})

test('Four-light courses, deep pointed surround, doors and stair on Lafayette', () => {
  for (const x of [5.12, 13.54, 22]) {
    for (const dx of [-1.5, -0.5, 0.5, 1.5]) near(hit(x + 1.17 * dx, 16.7, -3).kind, 9.375)
  }
  near(hit(14.02, 3.1, -3).d, -0.48)
  near(hit(10.23, 4.1, -3).d, -1.22)
  near(hit(13.79, 7.62, -3).kind, 9.375)
  near(top(13.54, -1.33), 1.5)
  near(top(13.54, -3.99), 0.15)
  assert.equal(top(13.54, -4.2), undefined)
})

test('Lafayette portal: straight hood above the arch, with recessed spandrels and shafts', () => {
  for (const side of [-1, 1]) {
    const x = 13.54 + side
    near(hit(x, 10.54, -3).d, -1.28)
    near(hit(x, 9.88, -3).d, -1.05)
    near(hit(13.54 + side * 2.98, 3.1, -3).d, -1.053)
    near(hit(13.54 + side * 2.98, 4.48, -3).d, -1.15, 0.015)
  }
})

test('Lafayette low windows: four recessed heads flanking two stone tablets', () => {
  for (const x of [5.12, 22]) {
    for (const a of [x - 1.85, x + 1.85]) {
      near(hit(a, 4.75, -3).d, -0.055)
      near(hit(a + 0.53, 4.72, -3).d, -0.18)
      near(hit(a + 0.08, 3.98, -3).kind, 9.375)
      near(hit(a + 0.08, 3.62, -3).d, -0.12)
    }
    near(hit(x, 3.7, -3).d, -0.094)
    near(hit(x, 3.18, -3).d, -0.19)
  }
})
