import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5000063.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Staten Island Borough Hall: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 5000063)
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

test('Staten Island Borough Hall: packed geometry is finite and inside the single-building budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('Borough Hall: the clock and stack rise separately above the mansards', () => {
  near(top(16.2, 19.8), 43.31)
  near(top(31, 9), 33.65)
  near(top(13, 13.7), 30.22)
  near(top(39.7, 6.9), 27.26)
  near(top(14, -12), 3.35)
  near(top(14, -26), 0.8)
  assert.equal(top(14, -31), undefined)
})

test('Borough Hall: the five central bays have two glazed tiers; entrance and column project', () => {
  for (const x of [9.16, 13.205, 17.25, 21.295, 25.34]) {
    for (const h of [8.24, 12.42]) near(hit(x + 0.2, h + 3.35, -2).kind, 9.375)
  }
  near(hit(17.8, 4.9, -2).kind, 9.375)
  near(hit(7.1375, 10.72, -2).d, -0.94, 0.02)
})

test('Borough Hall: broad lower lights and finer upper sashes sit behind stone jambs', () => {
  for (const x of [9.16, 13.205, 17.25, 21.295, 25.34]) {
    const lower = hit(x + 0.38, 3.35 + 8.44, -2)
    near(lower.kind, 9.375)
    near(lower.d, -0.11)
    near(hit(x + 0.04, 3.35 + 8.44, -2).d, -0.145) // main upright
    near(hit(x + 0.9, 3.35 + 8.44, -2).d, -0.3)
    near(hit(x + 0.38, 3.35 + 9.32, -2).d, -0.16) // transom
    near(hit(x + 0.38, 3.35 + 12.4, -2).d, -0.145) // upper muntin
    near(hit(x + 0.18, 3.35 + 13.3, -2).d, -0.16)
  }
})

test('Borough Hall: each copper hood frames curved glass below a clear upper dormer', () => {
  for (const x of [9.16, 13.205, 17.25, 21.295, 25.34]) {
    const crown = hit(x + 0.15, 3.35 + 19.52, -2)
    near(crown.kind, 9.375)
    near(crown.d, 0.29)
    near(hit(x + 0.73, 3.35 + 19.52, -2).d, 0.06)
    near(hit(x + 0.15, 3.35 + 20.05, -2).d, -0.1)
    const upper = hit(x + 0.11, 3.35 + 21.84, -2)
    near(upper.kind, 9.375)
    near(upper.d, 1.248)
  }
})
