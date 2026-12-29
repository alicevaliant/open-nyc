import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/carriage.js'
import spec from '../surveys/3002222.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Use the tile's actual street edge rather than renderer internals. +z is inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (1721 * TILE) / 4096
  const z = position[i + 2] - (5109 * TILE) / 4096
  const span = Math.hypot(21, 4)
  points.push(new Vector3((21 * x + 4 * z) / span, position[i + 1] + 0.68, (4 * x - 21 * z) / span))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit,
    nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d >= nearest) continue
    nearest = d
    hit = { x: p.x, y: p.y, depth: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}

test('123 Joralemon: stepped roof matches the two depth breaks and clears the rear notch', () => {
  const top = (x, d) => probe([x, 12, d], [0, -1, 0])
  for (const [x, d, h] of [
    [5, 3, 9.44],
    [1, 6.4, 9.44],
    [4, 6.4, 6.85],
    [8, 13, 6.85],
    [6, 17, 4.33],
  ]) {
    const hit = top(x, d)
    assert.equal(hit.kind, 5)
    assert.ok(Math.abs(hit.y - h) < 0.001)
  }
  assert.equal(top(8, 17), undefined)
  assert.ok(top(4.84, 0.3).y > top(1, 0.3).y + 1.8)
  assert.ok(top(1, 0.95).y > top(1, 0.3).y + 1)
})

test('clear reveals behind the front pairs, triplets, attic and two west arches', () => {
  const front = (x, h) => probe([x, h, -1], [0, 0, 1])
  const kinds = new Set()
  for (const [h, centers] of [
    [1.49, [2.45, 3.39, 5.16, 6.08]],
    [4.82, [1.62, 2.56, 3.48, 6.18, 7.13, 8.05]],
    [7.98, [4.79]],
  ]) {
    for (const x of centers) {
      const hit = front(x + 0.04, h)
      assert.ok(Math.abs(hit.depth - 0.16) < 0.001)
      kinds.add(hit.kind)
    }
  }
  assert.deepEqual(kinds, new Set([9.25, 9.375]))
  assert.ok(front(0.8, 1).depth > 0.56)
  assert.ok(front(7.9, 1).depth > 0.18)
  assert.ok(front(4.1, 1).depth < 0.01)
  for (const d of [2.37, 5.61]) {
    const hit = probe([-1, 7.3, d], [1, 0, 0])
    assert.equal(hit.kind, 9.375)
    assert.ok(hit.x > 0.12)
  }
})

test('bounded street projection and valid packed triangles', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x > -0.18 && x < 9.73 && y > -0.61 && y < 9.7 && z > -1.411 && z < 19.82)
    if (z < -0.301) assert.ok(y <= 1.251, 'only the low court projects beyond the cornice')
    if (z > 14.32) assert.ok(x < 7.42)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})
