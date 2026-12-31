import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2097352.js'
import spec from '../../../surveys/2097352.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 2, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('2097352: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('St Raymond: pitched nave crossed by the higher transept plane at the outer arm', () => {
  near(roof(8,12).h, 18.198)
  near(roof(14,12).h, 18.21)
  near(roof(4,23).h, 18.853)
  near(roof(18,28).h, 18.436)
  near(roof(19,11).h, 9.884)
  near(roof(11,43).h, 5.218)
  assert.ok(roof(11,38).h > 17 && roof(11,38).h < 19)
  assert.equal(roof(24,14), undefined)
  for (const x of [3.46,18.94]) near(roof(x,2.22).h,30.13)
})

test('St Raymond: rose behind its archivolt, paired tower lights and three doorways', () => {
  for (const x of [3.46,18.94]) {
    assert.equal(front(x+0.37,13.69).kind,9.375)
    near(front(x-0.41,9.66).z,-0.22)
    near(front(x,9.66).z,-0.26)
  }
  near(front(11.11,12.8).z,-0.74)
  for (let i = 0; i < 12; i++) {
    const angle = Math.PI*i/6
    const rose = front(11.11+2.28*Math.sin(angle),12.8+2.28*Math.cos(angle))
    assert.equal(rose.kind,9.375)
    near(rose.z,-0.81)
  }
  for (const x of [8.22,11.11,14]) near(front(x+0.42,3.17).z,-0.29)
  near(roof(11,-0.67).h,1.5)
  near(roof(11,-2.01).h,1.35)
  assert.equal(roof(11,-5),undefined)
})

test('St Raymond: the upper tower hoods turn down to the sill beneath eight blind arches', () => {
  for (const [x, spring, left] of [[3.46, 14.45, 1.34], [18.94, 14.71, 16.73]]) {
    // Recess between two raised stone orders, at the crown and on both jambs.
    for (const [radius, depth] of [[1.18, 0.11], [1.4, -0.04], [1.58, 0.15]]) {
      near(front(x, spring + radius).z, depth)
      for (const side of [-1, 1]) near(front(x + side * radius, 10.4).z, depth)
    }
    near(front(x + 1.58, 8.24).z, 0.24)
    const pitch = 4.15 / 8
    for (let i = 0; i < 8; i++) {
      near(front(left + (i + 0.5) * pitch, 17).z, 0)
      near(front(left + (i + 0.03) * pitch, 17).z, 0.13)
    }
  }
})
