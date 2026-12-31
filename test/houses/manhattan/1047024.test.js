import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1047024.js'
import spec from '../../../surveys/1047024.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const a = spec.ring[0], b = spec.ring[1]
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 5], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Brick Presbyterian Church: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Park Avenue: shaded three-bay porch behind the columns and separate small entrance', () => {
  near(front(8.13, 4).z, -0.466)
  near(front(12.67, 6).z, -0.491)
  for (const x of [6.15, 10.45, 14.57]) {
    near(front(x + 0.18, 2.2).z, -3.19)
    assert.equal(front(x + 0.18, 7.2).kind, 9.375)
  }
  near(front(25.28, 2.3).z, -2.94)
  near(front(10.74, 21.42).z, -3.235)
})

test('Park Avenue: shield rim projects over its field; jambs stand proud of doors and glazing', () => {
  near(front(10.45, 15.4).z, -0.4)
  near(front(11.28, 15.4).z, -0.26)
  near(front(11.47, 2.2).z, -2.95)
  near(front(11.41, 7.2).z, -3.23)
  near(front(10.45, 9.94).z, -3.23)
})

test('Park Avenue: fifteen pitched blades under the arch and four recessed panes across the lantern', () => {
  near(front(11.52, 26.2).z, -3.59) // stone beside the opening
  for (let i = 0; i < 15; i++) {
    const y = 25.65 + i * 0.255
    near(front(10.45, y + 0.03).z, -3.635)
    near(front(10.45, y + 0.15).z, -3.655)
    near(front(10.45, y + 0.2).z, -3.89)
  }
  for (let i = -3; i <= 3; i++) near(front(10.45 + i * 0.16, 32.5).z, i % 2 ? -4.19 : -4.12)
})

test('Park Avenue: pitched nave, stepped side roof and tower lantern', () => {
  near(roof(10.46, 22).h, 18.38)
  near(roof(24.7, 18).h, 10.05)
  near(roof(25, 31).h, 8.36)
  near(roof(25, 38).h, 11.14)
  near(roof(13.01, 6.25).h, 36.29)
  near(Math.max(...points.map(p => p.y)), 44.71)
})
