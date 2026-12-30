import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1001885.js'
import spec from '../../../surveys/1001885.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 65, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('85 Leonard Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('85 Leonard: lower street deck, set-back stage and sharp rear drop', () => {
  for (const [x, d, h] of [[3, 0.1, 24.42], [3, 0.46, 24.2], [3, 2, 23.335], [3, 10, 26.81],
    [0.4, 19, 23.335], [3, 29, 26.81], [3, 30.3, 23.335], [3, 33, 3.81]]) near(roof(x, d).h, h)
  assert.equal(roof(3, 37), undefined)
})

test('85 Leonard: lower and upper paired sashes, projecting shelves and keystones', () => {
  for (const x of [1.409, 3.649, 5.889]) {
    for (const y of [7.3, 11.76, 13.73, 16.1, 19.36, 20.71]) {
      for (const offset of [-0.44, 0.44]) {
        const light = front(x + offset, y)
        assert.equal(light.kind, 9.375)
        near(light.z, -0.29)
      }
    }
    for (const [y, z] of [[6.32, 0.65], [14.63, 0.46], [15.4, 0.73], [21.6, 0.43], [24.39, 1.04]]) {
      near(front(x, y).z, z)
    }
  }
  for (const x of [0.289, 2.529, 4.769, 7.009]) {
    assert.ok(front(x, 12.4).z > 0.25)
    assert.ok(front(x, 19.8).z > 0.22)
  }
})
