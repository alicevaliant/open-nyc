import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2097032.js'
import spec from '../../../surveys/2097032.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096
  const z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 50) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('East 138th Street: transept grid and paired narrow aisle arches', () => {
  assert.ok(front(6.34, 15).kind > 9.1)
  assert.ok(front(4, 16).kind < 9)
  for (const x of [4.21, 5.52, 7.16, 8.47]) near(front(x, 12.18).z, 0.13)
  for (const x of [4.53, 8.58]) assert.ok(front(x, 2.85).z > 0.55)
  for (const x of [14.19, 15.83, 18.63, 20.27, 23.07, 24.71]) {
    assert.ok(front(x + 0.15, 8.17).kind > 9.1)
  }
  for (const x of [27.83, 29.6, 31.37]) assert.ok(front(x + 0.17, 21.83).kind > 9.1)
})

test('Transept: eight rails across recessed glass, alternating quoins and a second arch behind the columns', () => {
  const rails = [7.8, 9.1, 10.4, 11.62, 12.8, 13.86, 14.44, 15.7]
  let bottom = 7.16
  for (const y of rails) {
    assert.ok(front(6.34, (bottom + y) / 2).kind > 9.1)
    near(front(6.34, y).z, 0.12)
    bottom = y
  }
  assert.ok(front(6.34, 16.3).kind > 9.1)
  near(front(6.34, 17).z - front(6.34, 16.3).z, 0.25)
  for (const x of [2.56, 10.12]) {
    near(front(x, 8.55).z, 0.37)
    near(front(x, 8.95).z, 0.15)
  }
  assert.ok(front(6.47, 3.3).kind > 9.1)
  near(front(6.47, 3.7).z - front(6.47, 3.3).z, 0.22)
  assert.ok(front(6.47, 4.91).z > front(6.47, 3.7).z)
})

test('Crossing, lower aisle and domed corner are distinct from the map slab', () => {
  near(above(6.55, -3).y, 21.05)
  near(above(19, -13.08).y, 21.03)
  near(above(19, -4).y, 10.08)
  near(above(29.6, -4.58).y, 39.07)
  near(above(6.45, -13.5).y, 27.55)
  assert.equal(above(9, 1.5), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
})
