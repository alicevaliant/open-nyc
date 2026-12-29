import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2097446.js'
import spec from '../surveys/2097446.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1], w = Math.hypot(u, v)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / w, position[i + 1] + 0.68, (v * x - u * z) / w))
}
function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      distance = d
      hit = { depth: p.z, height: p.y, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const top = (x, d) => cast([x, 60, d], [0, -1, 0])
const front = (x, y) => cast([x, y, -8], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('sound packed triangles within the individual study budget', () => {
  assert.ok(index.length < 3 * 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('St. Frances: glazed drum, shallow cap, cross, stepped returns and two wings', () => {
  near(top(-6.73, 11.04).height, 27.34)
  for (const r of [1.29, 3.87, 5.16]) near(top(-6.73 + r, 11.04).height, 19.8 - 0.03216 * r * r)
  for (const [x, depth, h] of [
    [12, 2.5, 10.71], [13, 11, 13.27], [12, 19, 10.71], [-8, -2, 10.71],
    [-17, -2, 7.25], [-23, 3, 7.25], [-21, 10, 13.27], [-11, 24, 10.71],
    [16.7, -2.4, 8.25], [21.5, 2.5, 10.71], [21, 19, 10.71],
  ]) near(top(x, depth).height, h)
  assert.equal(top(21.5, 6), undefined)
  assert.equal(top(-19, -5), undefined)
})

test('Byron Avenue: four staggered lights, colored door and canopy, pier and end lattice', () => {
  for (const x of [0.35, 3.56, 8.4, 13.2]) {
    const pane = front(x, 6.45)
    near(pane.depth, 0.18)
    assert.equal(pane.kind, 9.375)
    near(front(x, 9.74).depth, -0.086)
  }
  near(front(13.7, 2.2).depth, -1.48)
  near(front(16.55, 4.9).depth, -3.15)
  near(front(21.24, 8.2).depth, -0.122)
  near(front(21.36, 8.2).depth, -0.115)
})
