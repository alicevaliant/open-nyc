import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1035460.js'
import spec from '../../../surveys/1035460.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 65, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('20 East 50th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('East 50th: street ridge, set-back roofs and lower rear deck', () => {
  for (const [x, d, h] of [[1, 0.24, 50.4], [8.31, 0.24, 51.9], [8, 2, 48.45],
    [9, 7, 52.43], [14, 8, 49.135], [16, 16, 49.9], [5, 26, 46.12]]) near(roof(x, d).h, h)
  assert.equal(roof(8, 31), undefined)
})

test('East 50th: three arches, paired lights and projecting central ribs', () => {
  for (const x of [4.25, 8.31, 12.37]) {
    near(front(x, 6.82).z, -0.05)
    near(front(x + 1.16, 6.55).z, -0.09)
    for (let i = 0; i < 9; i++) {
      const y = 9.4 + i * 3.73
      for (const offset of [-0.69, 0.69]) {
        const light = front(x + offset, y)
        assert.equal(light.kind, 9.375)
        near(light.z, -0.246)
      }
      near(front(x, y).z, 0.14)
    }
    assert.equal(front(x, 45.6).kind, 9.375)
  }
  for (const x of [6.28, 10.34]) near(front(x, 18).z, 0.39)
})
