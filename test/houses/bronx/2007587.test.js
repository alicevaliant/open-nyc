import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2007587.js'
import spec from '../../../surveys/2007587.json' with { type: 'json' }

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
const above = (x, z, y = 16) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('East Tremont: three recessed lancets below the large light, two belfry openings above', () => {
  for (const x of [1.91, 3, 4.09]) {
    const opening = front(x, 7.6)
    near(opening.z, -0.24)
    assert.ok(opening.kind > 9.125)
    near(front(x, 8.87).z, 0)
  }
  assert.ok(front(2.43, 7.6).z > 0)
  assert.ok(front(2.55, 13).kind > 9.125)
  near(front(2.96, 13).z, -0.08)
  for (const x of [1.68, 4.49]) {
    near(front(x, 22.01).z, -0.083)
    near(front(x, 22.11).z, -0.24)
  }
})

test('Great gable: four columns of glass well behind the bell tower', () => {
  for (const x of [9.5, 10.75, 11.95, 13.14]) {
    const p = front(x, 7.9)
    assert.ok(p.kind > 9.125)
    assert.ok(p.z < -3.7 && p.z > -3.87)
  }
  assert.ok(front(11.35, 7.9).z > -3.68)
  assert.equal(front(11.36, 14.43).kind, 0)
  assert.equal(front(11.36, 17.7).kind, 5)
})

test('Crenellated tower, high nave, lower crossing ridges and southwest extension', () => {
  const roof = (x, depth) => above(x, -depth, 30).y
  near(roof(0.35, 0.16), 27.43)
  near(roof(3, 3), 25.75)
  near(roof(7.45, 13.43), 21.54)
  assert.ok(Math.abs(roof(11.48, 7.1) - 16.41) < 0.2)
  assert.ok(Math.abs(roof(11.3, 19.4) - 16.41) < 0.2)
  assert.ok(Math.abs(roof(20, 13.7) - 14.95) < 0.25)
  near(roof(2.7, 24), 9.25)
  assert.equal(above(20, -4, 30), undefined)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
})
