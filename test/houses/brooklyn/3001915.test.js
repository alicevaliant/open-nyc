import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3001915.js'
import spec from '../../../surveys/3001915.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = 51, dz = 19, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2143 * TILE / 4096, z = position[i + 2] - 4632 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

const hit = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, d: p.z, kind }))
const roof = (x, d) => hit([x, 60, d], [0, -1, 0])?.h
const face = (x, h) => hit([x, h, -8], [0, 0, 1])
const near = (v, h) => assert.ok(Math.abs(v - h) < 0.015, `${v} != ${h}`)

test('129 Pierrepont: hip on four unequal pitches, table and lightwell', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(roof(4, 13), 42.466)
  near(roof(20, 13), 42.21)
  near(roof(12, 6), 42.058)
  near(roof(12, 28), 42.397)
  near(roof(12, 17), 46.937)
  near(roof(11.9, 23), 47.55)
  near(roof(2, 30.3), 45.21)
  near(roof(0.5, 10), 46.525)
  assert.equal(roof(0.5, 22), undefined)
})

test('129 Pierrepont: projected entry, three high lights and five Clinton arches', () => {
  assert.equal(face(12.16,7.42).kind, 9.375)
  near(face(12.16,7.42).d, -0.74)
  assert.equal(face(12.16,7.77).kind, 0)
  for (const x of [4.18,12.18,20.48]) {
    assert.equal(face(x+0.21,21.84).kind, 9.375)
    assert.equal(face(x+0.21,22.6).kind, 0)
  }
  for (const d of [3.22,9.94,15.03,20.11,27.33]) {
    const across = y => hit([33,y,d+0.18],[-1,0,0])
    assert.equal(across(7.28).kind, 9.375)
    assert.equal(across(7.61).kind, 0)
  }
})
