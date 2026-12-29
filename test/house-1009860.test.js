import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009860.js'
import spec from '../surveys/1009860.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Local to the actual northeast corner of No. 16, z inward from Grove.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (309 * TILE) / 4096
  const z = position[i + 2] + (4523 * TILE) / 4096
  points.push(new Vector3((-12 * x + 5 * z) / 13, position[i + 1] + 0.68, (5 * x + 12 * z) / 13))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -0.45], [0, 0, 1])
const top = (x, d) => probe([x, 15, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('16 Grove: one falling roof over the skew lot, not the shared 13 m extrusion', () => {
  for (const [x, d, h] of [[3, 0.2, 12.197], [4, 6, 11.526], [1.1, 12.84, 10.735], [6, 12.5, 10.774]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(5.48, 12.84), undefined)
  assert.equal(top(0.19, 11), undefined)
  near(top(5.78, 9.5).height, 13.64)
  near(top(5.13, 9.5).height, 11.121)
})

test('16 Grove: ten recessed sashes, a raised lower sash and a projecting upper-right unit', () => {
  for (const [y, centers] of [
    [0.33, [1.08, 3.03]], [2.53, [1.09, 3.04]],
    [6.03, [1.12, 3.04, 4.9]], [9.62, [1.15, 3.04, 4.93]],
  ]) {
    for (const x of centers) {
      const hit = front(x, y)
      near(hit.depth, 0.17)
      assert.ok(hit.kind === 9.375 || hit.kind === 9.25)
    }
  }
  assert.equal(front(3.03, 5.815).kind, 0)
  near(front(4.93, 9.27).depth, -0.254)
  near(front(3.04, 9.27).depth, 0.17)
  near(front(4.9, 7.84).depth, -0.219)
  for (const x of [0.38, 2.43, 3.79]) assert.ok(front(x, 3.13).depth < -0.075)
})

test('16 Grove: deep right door and transom, projecting cornice and six separate risers', () => {
  near(front(4.94, 2.73).depth, 0.38)
  const transom = front(4.94, 4.18)
  near(transom.depth, 0.38)
  assert.equal(transom.kind, 9.375)
  near(front(4.94, 5.12).depth, -0.336)
  near(front(4.94, 12.17).depth, -0.382)
  for (let i = 0; i < 6; i++) {
    const tread = probe([4.92, 1.9, -1.55 + 0.241 * i], [0, -1, 0])
    near(tread.height, 0.222 * (i + 1))
  }
  near(probe([4.92, 1.9, -0.06], [0, -1, 0]).height, 1.55)
  assert.equal(top(4.92, -1.72), undefined)
  assert.ok(probe([4.105, 3, -0.73], [0, -1, 0]).height > 1.7)
})

test('16 Grove: bounded frontage, both party lines and nondegenerate packed faces', () => {
  assert.ok(index.length / 3 < 10000)
  for (const { x, y, z } of points) {
    const d = Math.max(0, z)
    assert.ok(x >= 0.0401 * d - 0.001 && x <= 5.885 + 0.02763 * d)
    assert.ok(y >= -1.401 && y <= 13.641 && z >= -1.668 && z <= 13.022)
    if (z < -0.385) assert.ok(y <= 2.185)
    if (z < -1.1) assert.ok(x > 4 && x < 5.88)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})
