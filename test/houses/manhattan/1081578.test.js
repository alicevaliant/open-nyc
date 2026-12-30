import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1081578.js'
import spec from '../../../surveys/1081578.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const [a, b] = spec.ring.slice(34)
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1081578: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Central Park West: five conical roof slopes and finials', () => {
  for (const [x,d,r,eave,peak] of spec.fit.wards) {
    const flank = roof(x + (r+0.51)/2, d)
    assert.equal(flank.kind, 5)
    near(flank.h, (peak+eave)/2)
    assert.ok(Math.abs(roof(x,d).h - peak - 1.17) < 0.01)
  }
  near(roof(40.54,44.02).h,21.40)
})

test('Central Park West: stepped west tower, roof gallery, court and arcade', () => {
  near(roof(8,8).h,83.68)
  near(roof(16,8).h,86.1)
  near(roof(29,8).h,75.51)
  near(roof(21,58).h,6.30)
  assert.equal(roof(22,29),undefined)
  const fromPark = (x,h) => cast([x,h,-66],[0,0,1])
  near(fromPark(20.67,3.1).z,-59.55)
  near(fromPark(21.71,3.1).z,-55.24)
  assert.equal(cast([48,8,-35.11],[-1,0,0]).kind,9.375)
  near(fromPark(21.71,5.3).z,-59.54)
})
