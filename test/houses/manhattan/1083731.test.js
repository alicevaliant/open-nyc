import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { brickFace } from '../../../src/row-frame.js'
import { draw } from '../../../src/houses/manhattan/1083731.js'
import spec from '../../../surveys/1083731.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const [a, b] = [spec.ring[0], spec.ring[5]]
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 50, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Holy Cross Church: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Holy Cross: recessed blue lights, centre doors and metal louvers between paired towers', () => {
  for (const x of [12.05, 13.24, 14.42]) {
    const light = front(x, 11.1)
    assert.equal(light.kind, 9.375)
    assert.ok(light.z < -3.2 && light.z > -3.3)
  }
  assert.ok(front(13.45, 2.65).z < -2.95)
  assert.ok(front(2.81, 17.53).z > -0.16)
  assert.ok(front(2.81, 17.62).z < -0.36)
  assert.ok(front(18, 13).z > -2.7)
})

test('Holy Cross: mouldings return to the entrance heads and the tracery meets the blue glass', () => {
  const { axis, check } = spec.sources[0].planes.center
  const x = check[0][0]
  const section = meshProbe(outwardPoints(position, axis.map(i => spec.ring[i])), index, detail)
  // Look straight up between the wall and the projecting edges, not at their fronts.
  const underside = (u, y, z) => section([x + u, y, z], [0, 1, 0]).y
  near(underside(0, 6, 0.072), 6.31)
  near(underside(0, 6, 0.11), 6.48)
  for (const u of [-6.15, 6.04]) near(underside(u, 5.6, 0.072), 6.06)
  near(underside(1.4, 6.6, 0.21), 8.58 - 1.4 * 1.94 / 2.3)
  near(underside(0, 17.45, 0.075), 17.81)
  near(underside(0, 16.33, -0.3), 16.527) // horizontal chord of the six-point figure
  near(underside(1.21, 15.58, -0.25), 15.93)
  for (const [u, y] of [[0, 16.14], [1.21, 15.58]]) {
    const glass = section([x + u, y, 1], [0, 0, -1])
    near(glass.z, -0.42)
    assert.equal(glass.kind, 9.375)
  }
  assert.equal(section([x + 3.5, 10.95, 1], [0, 0, -1]).kind, brickFace)
})

test('Holy Cross: steps to raised doors, three ridge directions and lantern above the crossing', () => {
  near(roof(12, 1.72).h, 1.85)
  near(roof(12, -0.55).h, 1.85 * 5 / 11)
  near(roof(13.21, 9).h, 22.916)
  near(roof(4, 21.44).h, 20.775)
  near(roof(12.976, 30).h, 20.943)
  near(roof(13.16, 21.46).h, 40.97)
  near(roof(3.01, 2.77).h, 27.51)
  near(roof(23.57, 3.45).h, 27.08)
})
