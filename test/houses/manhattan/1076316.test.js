import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1076316.js'
import spec from '../../../surveys/1076316.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const a = spec.ring[0], b = spec.ring[1]
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('321 East 73rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('East 73rd: broad deck, central box, measured cross-slope at right and notch behind', () => {
  for (const [x, d, y] of [[5, 7, 24.23], [12, 8, 26.86], [17, 10, 27.6421],
    [19, 12, 28.7956], [18, 20, 27.425], [19, 25, 24.23]]) near(roof(x, d).h, y)
  assert.equal(roof(21.8, 26), undefined)
})

test('East 73rd: six arched pairs, lower orders, and portico over two doors to the right', () => {
  for (const x of [2.33, 5.69, 9.03, 12.37, 15.75, 19.04]) {
    const pane = front(x + 0.34, 20.51)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -0.32)
    near(front(x + 0.34, 15.89).z, -0.22)
  }
  for (const x of [2.47, 5.8, 9.07, 12.38, 15.73, 18.99]) {
    near(front(x - 0.38, 10.98).z, -0.34)
    near(front(x + 0.38, 6.82).z, -0.3)
  }
  for (const x of [12.58, 16.24]) near(front(x, 2.5).z, -0.47)
  near(front(14.55, 5.7).z, 1.75)
  near(front(5.7, 5.7).z, -0.3)
  near(front(8, 25.1).z, 1.43)
})
