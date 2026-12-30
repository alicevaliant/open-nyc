import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1048902.js'
import spec from '../../../surveys/1048902.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 6], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('232 East 90th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('232 East 90th: gable steps above the two measured nave planes', () => {
  near(roof(6.12, 0.55).h, 27.8)
  for (const [x, h] of [[1.23, 22.72], [3.12, 24.02], [5.54, 25.62], [8.52, 24.02], [11.32, 22.72]]) {
    near(roof(x, 1).h, h)
    for (const d of [5, 18, 29]) near(roof(x, d).h, 22.733 - 0.4482 * Math.abs(x - 6.12))
  }
})

test('232 East 90th: five recessed lights and three porch openings', () => {
  for (let i = -2; i <= 2; i++) {
    const light = front(6.26 + i * 1.26, 12.51)
    near(light.z, -0.49)
    assert.equal(light.kind, 9.375)
  }
  for (const x of [4.05, 6.12, 8.19]) {
    near(front(x, 2.46).z, 0.13)
    near(front(x, 3.28).z, 0.56)
  }
  near(front(6.26, 19.65).z, 0.22)
})
