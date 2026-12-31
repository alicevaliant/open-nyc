import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5000187.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Brighton Heights Reformed Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 5000187)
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

test('Brighton Heights Reformed Church: packed geometry is finite and inside the single-building budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('Four peaked bays stand in front of the pitched nave; the spire clears both ridges', () => {
  for (const x of [5.95, 9.52, 13.09, 16.66]) {
    near(top(x, 0.1), 8.99)
    near(hit(x + 0.22, 5, -1).kind, 9.375)
    near(hit(x + 0.1, 7, -1).kind, 9.375)
  }
  near(top(7, 8.4), 15.09)
  near(top(7, 4.2), 10.955)
  near(top(34.64, 1), 14.34)
  near(top(-1.55, 13), 37.82)
  assert.equal(hit(-2, 9, 10), undefined)
})

test('Nave lights sit behind returned jambs and pointed heads, with the cross rails below the mullion face', () => {
  for (const x of [5.95, 9.52, 13.09, 16.66]) {
    near(hit(x + 0.22, 5, -1).d, -0.11)
    near(hit(x + 0.73, 5, -1).d, -0.21)
    near(hit(x + 0.52, 7.1, -1).d, -0.21)
    near(hit(x, 5, -1).d, -0.16)
    for (const h of [4.06, 5.25, 6.47]) near(hit(x - 0.31, h, -1).d, -0.15)
  }
})

test('One offset pipe per inter-gable gutter, not paired posts on the brick', () => {
  for (const x of [7.735, 11.305, 14.875]) {
    near(hit(x, 3, -1).d, -0.23)
    for (const s of [-1, 1]) near(hit(x + s * 0.395, 3, -1).d, 0)
    near(hit(x, 6.35, -1).d, -0.45)
    near(hit(x, 6.6, -1).d, -0.5)
    near(top(x, -0.24), 6.725)
  }
})
