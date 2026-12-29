import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3001784.js'
import spec from '../surveys/3001784.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const pts = []
// Independently reconstruct local x, height above curb and positive depth from
// the Willow edge. The shared starting vertex in the city record isn't a center.
const span = Math.hypot(-6, 15)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (1470 * TILE) / 4096, z = position[i + 2] - (4267 * TILE) / 4096
  pts.push(new Vector3((15 * z - 6 * x) / span, position[i + 1] + 0.68, (15 * x + 6 * z) / span))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(pts[a], pts[b], pts[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    hit = { y: p.y, d: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const top = (x, d) => probe([x, 18, d], [0, -1, 0])
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
function near(actual, expected, tolerance = 0.002) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)
}

test('155 Willow: two gable peaks stand above a broken pitch, with a separate rear shed', () => {
  for (const [d, y] of [[1, 9.99], [4.9, 13.07], [6.55, 13.55], [8.65, 12.78], [12.7, 9.704]])
    near(top(3.74, d).y, y, 0.02)
  for (const x of [2.43, 5.47]) {
    near(top(x, 1).y, 11.65, 0.01)
    assert.ok(top(x - 0.63, 1).y < 11.32)
    assert.ok(top(x + 0.63, 1).y < 11.32)
  }
  near(top(5, 12).y, 11.21, 0.03)
  assert.ok(top(5, 12).y > top(2.1, 12).y + 0.8)
  assert.ok(top(7.19, 2.8).y > 15 && top(7.5, 12.47).y > 14)
})

test('lower rear wing follows both turns in the lot and drains across it', () => {
  assert.equal(top(3.65, 14.8), undefined)
  near(top(2, 14.8).y, 7.925, 0.01)
  near(top(3.65, 16).y, 7.68, 0.01)
  assert.ok(top(1.6, 18).y - top(4.1, 18).y > 0.4)
  assert.equal(top(5.1, 18), undefined)
  assert.equal(top(2, 21), undefined)
})

test('two parlor lights, three above, two arched dormers and the deeper left entrance', () => {
  const kinds = new Set()
  for (const [h, centers] of [[2.53, [3.8, 6.02]], [6.02, [1.53, 3.85, 6.13]], [10.99, [2.43, 5.47]]]) {
    for (const x of centers) {
      const hit = front(x, h)
      near(hit.d, h > 9 ? 0.432 : 0.193)
      kinds.add(hit.kind)
    }
  }
  assert.deepEqual(kinds, new Set([9.25, 9.375]))
  near(front(1.36, 2.85).d, 0.48)
  near(front(1.36, 4.18).d, 0.34)
  near(front(2.84, 3.3).d, 0, 0.01)
  assert.ok(front(3.8, 2.12).d < -0.36)
  assert.ok(front(3.8, 4.31).d < -0.08)
  assert.ok(front(3.8, 9.17).d < -0.4)
})

test('flight rises to a clear landing beside the fence and stays within the frontage', () => {
  for (let i = 0; i < 8; i++) near(top(1.36, -0.78 - i * 0.263).y, (8 - i) * 1.47 / 8)
  assert.ok(top(2.304, -1.71).y > 1.8)
  assert.ok(top(1.36, -2.55).y < 0.2)
  assert.ok(top(5.37, -2.57).y > 1)
  assert.ok(index.length / 3 < 7500)
  for (const { x, y, z } of pts) {
    assert.ok(x > -0.01 && x < 7.985 && y > -0.61 && y < 15.2 && z > -2.781 && z < 20.85)
    // 157 starts at x = 7.312. Its map edge runs (31,14) in grid units.
    if (z > 0) assert.ok(x <= 7.313 + z * (15 * 14 - 6 * 31) / (15 * 31 + 6 * 14))
    else assert.ok(x < 7.313)
    if (z < -0.5) assert.ok(y < 2.61)
    if (z > 13.6 && z < 15.36) assert.ok(x < 3.12)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(pts[index[i]], pts[index[i + 1]], pts[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})
