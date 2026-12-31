import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, depthHit, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3146153.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = spec.ring
const w = Math.hypot(bx - ox, bz - oz), u = (bx - ox) / w, v = (bz - oz) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
assert.ok(index.length <= 36000)
assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
const top = (x, d) => hit(x, 110, d, 0, -1, 0)?.y

test('Shore Road: the high entrance and shoulders fall away to the low court and rear', () => {
  near(top(19, -4), 10.59)
  near(top(46, -4), 14.75)
  near(top(56, -4), 10.44)
  near(top(32, -14), 14.18)
  near(top(10, -44), 13.66)
  near(top(32, -44), 3.13)
  near(top(53, -44), 13.66)
  near(top(19, -74), 3.64)
  near(top(5, -22), 19.2)
})

test('Shore Road: deep curtain wall behind the brick plane; projecting metal marquee', () => {
  const pier = hit(42, 7.6, 6)
  const light = hit(45.6, 7.6, 6)
  const canopy = hit(45.6, 2.94, 6)
  near(light.kind, 9.375)
  near(light.d, 1.03, 0.04)
  assert.ok(pier.d - light.d > 1 && canopy.d > pier.d)
  near(hit(37, 8, 6).kind, 9.375)
})

function wallDepth(edge) {
  const local = outwardPoints(position, spec.ring.slice(edge))
  return (x, y) => depthHit(local, index, detail, [x, y, 1], [0, 0, -1]).d
}

test('Shore Road: four recessed apron panels, continuous mullions and a rolled marquee end', () => {
  const front = wallDepth(2)
  for (let i = 0; i < 4; i++) {
    const x = 2.83 + i * 1.55
    near(front(x + 0.77, 5.9), -1.06)
  }
  for (const x of [4.38, 5.93, 7.48]) {
    near(front(x, 5.9), -0.955)
    near(front(x, 7.9), -0.955)
  }
  near(front(6, 2.85), 0.27)
  near(front(6, 3.05), 0.315)
  near(front(8.93, 2.85), 0.164, 0.01)
})

test('Shore Road: pierced return and two pale rims around the cross channel', () => {
  const side = wallDepth(3), wing = wallDepth(4)
  for (const x of [0.63, 0.85, 1.07]) {
    near(side(x, 4.04), -0.16)
    near(side(x, 3.91), 0)
  }
  near(side(0.74, 4.04), 0.03)
  near(wing(3.91, 7.3), 0.21)
  for (const x of [3.83, 4.0]) near(wing(x, 7.3), 0.29)
})
