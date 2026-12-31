import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1024728.js'
import spec from '../../../surveys/1024728.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = -68, dz = -39, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3250 * TILE / 4096, z = position[i + 2] + 11102 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, d: p.z, kind }))
const roof = (x, d) => hit([x, 60, d], [0, -1, 0])?.h
const face = (x, h) => hit([x, h, -8], [0, 0, 1])
const near = (v, h) => assert.ok(Math.abs(v - h) < 0.015, `${v} != ${h}`)

test('226 West 46th: clipped roof slopes, adjacent stage and rear step', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(roof(9, 7), 17.574)
  near(roof(10, 16), 20.064)
  near(roof(19, 25), 17.32)
  near(roof(5, 15), 22.33)
  near(roof(31, 7), 22.09)
  near(roof(30, 16), 24.73)
  near(roof(17, 29), 8.1)
  assert.equal(roof(17, 32), undefined)
})

test('226 West 46th: three open arches behind six piers and a scalloped lower canopy', () => {
  for (const x of [1.68, 5.07, 10.49, 15.87, 21.2, 24.47]) {
    near(roof(x+0.06, 0.36), 16.19)
    assert.ok(face(x, 7.45).d < 0.1)
  }
  for (const x of [7.82, 13.11, 18.31]) {
    near(face(x+0.35, 10.4).d, 2.52)
    assert.ok(face(x, 11.82).d < 0.1)
    const pendant = face(x+0.08, 9.42)
    assert.ok(pendant.d < 0.7)
    assert.equal(pendant.kind, 9)
  }
  near(roof(7.865, -2.98), 4.67)
  near(roof(10.56, -2.98), 4.24)
  assert.equal(roof(10.56, -3.24), undefined)
  assert.equal(face(7.01, 1.8).kind, 9.375)
})

test('226 West 46th: deep east doorways, solid spandrels and folded pilasters', () => {
  for (const x of [2.1, 7.01]) {
    near(face(x, 1.8).d, 0.76)
    near(hit([x, 1.8, 0.42], [0, 1, 0]).h, 2.97)
  }
  // Cross the recess obliquely. A floating door surround misses the jamb.
  near(hit([5.2, 1.8, 0], [-1, 0, 1]).d, 0.4)
  near(face(4.55, 1.8).d, 0.202)
  for (const x of [5.87, 9.8, 11.14, 15.11, 20.35]) near(face(x, 11.98).d, 0.35)
  for (const x of spec.fit.piers) {
    near(face(x, 7.45).d, -0.032)
    near(face(x + 0.085, 7.45).d, -0.09)
  }
})

test('226 West 46th: ribbed underside and street clearance at all three waves', () => {
  const soffit = x => hit([x, 1, -2.7], [0, 1, 0]).h
  for (const x of [7.865, 13.255, 18.645]) {
    near(soffit(x), 4.05)
    near(soffit(x + 0.11), 4.21)
    near(face(x + 0.11, 4.42).d, -3.03)
  }
  for (const p of points) {
    if (p.z < -0.2) assert.ok(p.y >= 3.719 && p.z > -3.17)
  }
})
