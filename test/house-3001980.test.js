import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3001980.js'
import spec from '../surveys/3001980.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
const points = []
// Independently project from the straight street edge. Here z is inward.
const span = Math.hypot(18, 7)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1785 * TILE / 4096
  const z = position[i + 2] - 4551 * TILE / 4096
  points.push(new Vector3((-18 * x - 7 * z) / span, position[i + 1] + 0.68, (18 * z - 7 * x) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: p.x, h: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 19, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.002, `${v} vs ${expected}`)

test('76 Pierrepont: raised ridge, two shoulders, lower rear terrace and final garden projection', () => {
  for (const [x, d, h] of [
    [3, 3.125, 16.0755], [7, 7.95, 16.999], [1, 9.1, 16.5555], [5, 12.69, 15.975],
    [1, 16.5, 10.5], [6, 16.5, 10.31], [2.4, 18.5, 6.18],
  ]) {
    const p = top(x, d)
    assert.equal(p.kind, 5)
    close(p.h, h)
  }
  for (const [x, d] of [[0, 18.2], [4, 17], [2, 19.2], [7, 17]]) assert.equal(top(x, d), undefined)
  close(top(3.7, -0.33).h, 15.6)
})

test('oriel above the door only; recessed triplet, paired sashes, attic and small lights', () => {
  for (const x of [1.39, 2.61]) {
    close(front(x, 7.9).d, -0.948)
    close(front(x, 9).d, -0.984)
  }
  close(front(2, 8).d, -1.071)
  close(probe([4.1, 8, -0.53], [-1, 0, 0]).x, 3.256)
  for (const x of [1.2, 2, 2.8]) close(front(x, 11).d, 0.18)
  for (const x of [5.19, 7.64]) {
    for (const [h, t] of [[3.6, 5.2], [7.8, 8.8], [11, 12], [13.65, 14.1]]) {
      const p = front(x, h)
      assert.ok([9.25, 9.375].includes(p.kind))
      close(p.d, 0.18)
      close(front(x, t).d, 0.144)
    }
  }
  for (const y of [1.42, 8.31, 11.68, 13.32]) close(front(6.44, y).d, 0.16)
  close(front(3.17, 13.32).d, 0.16)
  assert.ok(front(6.44, 4).d <= 0.001)
})

test('two flights and landing, open barrel, paired shafts and curved door glazing', () => {
  const down = (z) => probe([2, 3, -z], [0, -1, 0]).h
  for (const [z, h] of [[4.5, 0.19], [3.5, 0.95], [2.8, 1.52], [2.3, 1.52], [1.19, 2.47], [0.5, 2.66]])
    close(down(z), h)
  assert.equal(probe([3.5, 1.8, -0.51], [-1, 0, 0]), undefined)
  close(probe([3.5, 2.3, -0.51], [-1, 0, 0]).x, 3.39)
  for (const x of [0.77, 3.23]) {
    assert.ok(front(x, 5).d < front(x + 0.12, 5).d)
    assert.ok(front(x, 5).d < -0.96)
  }
  for (const x of [1.65, 2.35]) {
    close(front(x, 5.37).d, 0.23)
    assert.ok(front(x, 5.84).d < 0)
  }
})

test('bounded stoop and fence, open footway, finite triangles', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.423 && x < 8.742 && y >= -0.651 && y < 17.01 && z < 19.053)
    if (z < -0.01) assert.ok(x > -0.001 && -z < 6.403 - x * 0.028 - 1.45)
    if (z < -1.311 && x > 3.58) assert.ok(y < 0.95)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-8)
  }
})
