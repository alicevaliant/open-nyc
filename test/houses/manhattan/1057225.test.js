import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1057225.js'
import spec from '../../../surveys/1057225.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('325 Riverside Drive: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('325 Riverside: two roof rises and cut-ins remain distinguishable', () => {
  for (const [x, d, y] of [[6, 6, 45.13], [6.5, 12.5, 51.5], [10, 16, 48.2],
    [15, 22, 45.13], [8.17, 24.22, 54.423], [9.17, 24.22, 53.889], [4, 0.16, 46.38]]) {
    near(roof(x, d).h, y)
  }
  assert.equal(roof(16, 12), undefined)
  assert.equal(roof(14, 15), undefined)
  assert.equal(roof(16, 28), undefined)
  assert.equal(roof(5, -0.32), undefined)
})

test('325 Riverside: six by twelve axes along two adjoining facades', () => {
  for (const x of [3.41, 7.13, 9.17, 12.37, 14.42, 17.97]) {
    for (const y of [5.91, 15.2, 24.81, 40.33, 43.58]) {
      const hit = front(x, y)
      near(hit.z, -0.178)
      assert.equal(hit.kind, 9.375)
    }
  }
  near(front(3.41, 2.39).z, -0.26)
  near(front(6.3, 10.31).z, 0.298)
  for (const x of [5, 8.11, 10.36, 13.48, 16.4]) near(front(x, 30.28).z, 0)
  // Transform rays from West 105th Street into the Riverside frame.
  const [p, q] = [spec.ring.at(-1), spec.ring[0]]
  const du = q[0] - p[0], dv = q[1] - p[1], len = Math.hypot(du, dv)
  const u = (du * dx + dv * dz) / len / length, v = (dv * dx - du * dz) / len / length
  for (const x of [2.32, 5.39, 7.26, 10.1, 12.22, 15.05, 16.98, 19.56, 21.5, 23.92, 25.76, 28.23]) {
    const d = x - len * TILE / 4096
    const hit = cast([u * d - v, 37.31, v * d + u], [v, 0, -u])
    assert.equal(hit.kind, 9.375)
    near(hit.z, v * d - 0.178 * u)
  }
})
