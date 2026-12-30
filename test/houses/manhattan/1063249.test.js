import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1063249.js'
import spec from '../../../surveys/1063249.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1063249: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('West 156th: front gable gives way to a lower narrower nave and a polygonal apse', () => {
  for (const [x,d,h] of [[7.46,5,21.528],[3,5,19.8965],[7.15,18,18.917],[1.55,21,13.84],[7,28,14.22]]) {
    const hit = roof(x,d)
    near(hit.h,h)
    assert.equal(hit.kind,5)
  }
  assert.equal(roof(3,30),undefined)
  assert.equal(roof(0.1,11),undefined)
  near(roof(0.1,4).h,18.826)
})

test('Our Lady of Esperanza: five grilled arches, recessed portal and flanking columns', () => {
  for (const x of [2.99,5.23,7.34,9.47,11.62]) {
    const hit = front(x+0.1,16.68)
    near(hit.z,-0.23)
    assert.equal(hit.kind,9.375)
    near(front(x+0.84,15.12).z,0)
  }
  near(front(7.81,8.16).z,-0.28)
  near(front(7.79,4.099).z,-0.32)
  for (const x of [5.5,9.6]) assert.ok(front(x,2.2).z>0.52)
  for (const x of [2.66,12.31]) near(front(x+0.074,11.24).z,-0.18)
})
