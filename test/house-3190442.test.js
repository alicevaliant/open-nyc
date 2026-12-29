import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3190442.js'
import spec from '../surveys/3190442.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 0, uz = -10, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 5755 * TILE / 4096, z = position[i + 2] - 27946 * TILE / 4096
  points.push(new Vector3((ux * x + uz * z) / span, position[i + 1] + 0.68, (uz * x - ux * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: hit.x, h: hit.y, d: hit.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -6], [0, 0, 1])
const top = (x, d) => probe([x, 19, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Hubbard: hipped end, forward gabled wing, twin dormer and stack cap', () => {
  for (const [x, d, h] of [[2.78, 1.91, 8.144], [2.88, 4.3, 7.78], [3.54, 6.49, 8.125],
    [8.5, 2.183, 6.079], [8.5, 0, 4.85], [8.5, 4.9, 4.457], [6.41, 0.8, 6.245]]) {
    const p = top(x, d)
    close(p.h, h)
    assert.equal(p.kind, 5)
  }
  close(top(4.974, 1.76).h, 8.54)
  assert.equal(top(8.1, 7), undefined)
  assert.equal(top(10.9, 3), undefined)
  assert.equal(top(4, 9.2).kind, 5)
  assert.equal(top(4, 9.25), undefined)
})

test('Hubbard: two wall planes, five sashes, paired dormer and short foundation light', () => {
  for (const h of [1.93, 5.04]) close(front(3.39, h).d, 0.12)
  for (const [x, d] of [[5.81, -0.884], [7.53, -1.016], [9.69, -1.182]]) {
    const p = front(x, 1.9)
    assert.equal(p.kind, 9.375)
    close(p.d, d)
  }
  for (const x of [5.954, 6.866]) close(front(x, 5.04).d, -0.052)
  close(front(7.49, 0.294).d, -1.033)
  close(front(6.89, 0.438).d, -1.113)
})

test('Hubbard: projecting glazed vestibule, three risers and sloping cellar hatch clear of the street', () => {
  close(front(1.53, 1.42).d, -1.128)
  close(probe([3.1, 1.71, -0.34], [-1, 0, 0]).x, 2.398)
  for (const [z, h] of [[1.83, 0.186], [1.55, 0.372], [1.25, 0.558]])
    close(probe([1.7, 0.8, -z], [0, -1, 0]).h, h)
  for (const x of [5.15, 5.8]) {
    const h = (z) => probe([x, 1, -z], [0, -1, 0]).h
    assert.ok(h(1.24) > 0.66 && h(2) < 0.21)
  }
  assert.ok(index.length / 3 < 5000)
  for (const p of points) assert.ok(p.x > -0.1 && p.x < 10.87 && p.z > -4.48 && p.z < 9.51)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8, `triangle ${i / 3}`)
  }
})
