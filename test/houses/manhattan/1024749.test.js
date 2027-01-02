import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, outwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1024749.js'
import spec from '../../../surveys/1024749.json' with { type: 'json' }

const { position, index, detail, overhangs } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, 4], [0, 0, -1])
const top = (x, d) => hit([x, 28, -d], [0, -1, 0])
const up = (x, z) => hit([x, 1.55, z], [0, 1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`)

test('1565 Broadway uses one skewed lot of the shared map feature', () => {
  const feature = loadHouseFeature(spec)
  const rings = feature.loadGeometry().filter(r => r[0].x === 3462 && r[0].y === 1156)
  assert.equal(rings.length, 1)
  const ring = rings[0].slice(1).reverse().map(p => [p.x, p.y - 12288])
  assert.deepEqual(spec.ring, ring)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-8, '1565 Broadway')
  // Project every buried point onto the two raking party planes.
  for (const { x, z } of points) {
    assert.ok(x >= -0.001 && x >= -z * 5.18945 / 19.18346 - 0.001)
    assert.ok(x <= 7.027 + Math.max(0, -z) * 4.66467 / 17.63829)
  }
})

test('paired recessed doors at left and a high sill only on the right', () => {
  for (const x of [1.67, 2.66]) {
    near(front(x, 0.57).z, -0.244)
    assert.equal(front(x, 0.57).kind, 9.25)
  }
  for (const x of [2.05, 2.31]) assert.ok(front(x, 1.3).z > -0.10)
  near(front(2.18, 2).z, -0.157)
  near(front(3.46, 2).z, -0.006)
  near(front(4.15, 0.55).z, -0.066)
  near(front(4.15, 2).z, -0.145)
  assert.equal(front(4.15, 2).kind, 9.25)
  near(front(3, 3.6).z, 0.052)
  assert.ok(front(3, 4.4).z > 0.14)
  near(front(3, 4.48).z, 0.36)
  near(front(3, 5.9).z, -0.12)
})

test('projecting box has a recessed row of lamps and clear pavement beneath', () => {
  near(up(1, 2.2).y, 6.48)
  for (let i = 0; i < 7; i++) assert.equal(up(1.143 + 0.79 * i, 1.48).kind, 9)
  near(up(3.1, 1.48).y, 6.66)
  assert.equal(up(3.5, 2.28), undefined)
  const walk = indexSurface(position, index, Infinity, overhangs)
  for (const p of [0.20, 0.9, 1.85]) {
    // Metres out from the Broadway edge midpoint, relative to world grade.
    const x = 1567.78835 + 0.966235 * p, z = -5041.67967 + 0.257663 * p
    near(walk(x, z), 19.94 - 0.68)
    assert.equal(walk(x, z, -2, -0.68), -2)
  }
})

test('raised front cap, low inner roof and rising strip confined to rear left', () => {
  near(top(4, 1.5).y, 19.94)
  near(top(4, 7).y, 15.07)
  near(top(5.5, 15).y, 16.907)
  near(top(5.7, 17).y, 17.319)
  near(top(9, 17).y, 15.07)
  assert.equal(top(2, 15), undefined)
  assert.equal(top(8, 19), undefined)
})
