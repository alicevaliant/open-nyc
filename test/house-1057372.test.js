import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1057372.js'
import spec from '../surveys/1057372.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Metres from the first corner; depth increases into the lot.
const u = -27, v = 39, span = Math.hypot(u, v)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (6994 * TILE) / 4096
  const z = position[i + 2] - (-23168 * TILE) / 4096
  points.push(new Vector3((u * x + v * z) / span, position[i + 1] + 0.68, (v * x - u * z) / span))
}

function hit(x, y, d, direction) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const front = (x, y) => hit(x, y, -10, [0, 0, 1])
const top = (x, d) => hit(x, 80, d, [0, -1, 0])
const close = (actual, expected, tol = 0.003) => assert.ok(Math.abs(actual - expected) < tol, `${actual} vs ${expected}`)

test('425 Riverside Drive, Manhattan: packed mesh and triangle budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

test('Riverside: inset upper wing and two separate service caps preserve the courts', () => {
  for (const [x, d, y] of [[4, 7, 47.74], [8, 28, 47.74], [15, 10, 50.88], [34, 7, 50.88], [26, 28, 57.3], [18, 38, 54.4]]) {
    const sample = top(x, d)
    close(sample.y, y)
    assert.equal(sample.kind, 5)
  }
  assert.equal(top(14, 18), undefined)
  assert.equal(top(2, 39), undefined)
})

test('Two Riverside planes: narrow interleaved stacks and an isolated projecting sill', () => {
  for (const x of [3.33, 7.54, 11.61, 14.46, 17.24, 19.98, 22.94, 25.69, 28.88, 32.77, 36.36]) {
    const sample = front(x + 0.12, 25.38)
    assert.equal(sample.kind, 9.375)
    close(sample.d, Math.max(0, x + 0.12 - 21.47) * 0.0963 - 0.091, 0.01)
  }
  assert.notEqual(front(15.21, 25.38).kind, 9.375)
  assert.equal(front(12.36, 25.38).kind, 9.375)
  close(front(7.54, 18.2).d, -0.41)
  assert.ok(front(3.33, 18.2).d > -0.2)
  close(front(19.73, 1.3).d, -0.19)
  close(front(3.8, 9.18).d, -0.16)
})

test('West 115th Street: near corner single, then wider lights and stone heads', () => {
  const at = (y, d) => hit(-10, y, d, [1, 0, 0])
  for (const d of [2.6, 6.3, 10.25, 14.1]) assert.equal(at(22.4, d).kind, 9.375)
  assert.notEqual(at(22.4, 3.29).kind, 9.375)
  assert.equal(at(22.4, 7.13).kind, 9.375)
  assert.ok(at(9.17, 6.8).x < -0.7)
})
