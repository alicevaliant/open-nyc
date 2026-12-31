import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3001891.js'
import spec from '../../../surveys/3001891.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = -16, dz = 43, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2002 * TILE / 4096, z = position[i + 2] - 4194 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, d: p.z, kind }))
const roof = (x, d) => hit([x, 60, d], [0, -1, 0])?.h
const face = (x, h) => hit([x, h, -8], [0, 0, 1])
const near = (v, h) => assert.ok(Math.abs(v - h) < 0.015, `${v} != ${h}`)

test('125 Henry: shallow nave behind the raised gable, separate belfry and spire', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  near(roof(2.4, 2.6), 20.74)
  near(roof(19.09, 1.5), 21.6)
  near(roof(11.41, 16), 14.28)
  near(roof(4.5, 16), 12.57)
  near(roof(18.4, 16), 12.52)
  assert.equal(roof(0.6, 9), undefined)
})

test('125 Henry: three recessed doors and flights below three distinct lancets', () => {
  for (const x of [8.49, 11.76, 14.98]) {
    near(face(x + 0.42, 2.52).d, 0.411)
    near(roof(x, -0.6), 1.05)
    near(roof(x, -1.99), 0.183)
    assert.equal(roof(x, -2.3), undefined)
  }
  for (const [x, head] of [[8.36, 11.47], [11.78, 12.84], [15.25, 11.47], [19.18, 11.38]]) {
    assert.equal(face(x + 0.012, head - 0.17).kind, 9.375)
    assert.equal(face(x + 0.012, head + 0.21).kind, 0)
  }
})

test('125 Henry: paired heads above the transom and a raised ring between them', () => {
  for (const x of [11.06, 12.5]) {
    near(face(x, 10.5).d, 0.081) // vertical bar
    near(face(x, 10.68).d, 0.069) // transom
    near(face(x, 10.9).d, 0.205) // glass above, not a continuing bar
    near(face(x, 11.63).d, 0.113) // crown of each small arch
  }
  near(face(11.78, 11.4).d, 0.065)
  near(face(11.78, 11.95).d, 0.205)
})

test('125 Henry: the middle portal has an inner order and two flanking lantern roofs', () => {
  for (const side of [-1, 1]) {
    near(face(11.76 + side * 0.89, 3).d, 0.115)
    near(face(11.76 + side * 0.8, 3).d, 0.147)
  }
  near(face(11.76, 5.73).d, 0.115)
  for (const x of [10.1, 13.38]) {
    near(face(x, 5.25).d, -0.705)
    near(face(x, 5.76).d, -0.64)
  }
})
