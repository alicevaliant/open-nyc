import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1016004.js'
import spec from '../surveys/1016004.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const [[a, b], [c, d]] = spec.ring
const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  vertices.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}

function cast(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), point = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, point)) {
      const t = ray.origin.distanceTo(point)
      if (t < distance) {
        distance = t
        result = { y: point.y, depth: point.z, kind: detail[3 * a + 2] }
      }
    }
  }
  return result
}
const front = (x, y) => cast([x, y, -4], [0, 0, 1])
const top = (x, d) => cast([x, 120, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('424 Fifth Avenue: nondegenerate geometry within study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Fifth Avenue: recessed arch, broad bays flanking the pinched pair and projected corbel course', () => {
  near(front(22.5, 2).depth, 1.32)
  near(front(22.8, 9.91).depth, 1.36)
  near(front(25, 9.91).depth, 0)
  for (const x of [2.71, 16.1, 22.8, 29.5, 42.91]) assert.equal(front(x, 20.1).kind, 9.375)
  assert.equal(front(16.96, 20.1).kind, 0)
  assert.equal(front(23.65, 20.1).kind, 9.375)
  near(front(21, 27.8).depth, -1.19)
  near(front(21, 49).depth, -1.57)
})

test('interrupted roof deck, higher rear blocks and retained north wing notch', () => {
  for (const [x, d, y] of [
    [2, 10, 49.2], [8, 11, 45.92], [26, 15, 46.45], [24, 27, 45.99],
    [28, 55, 52.6], [37, 62, 53.52], [12, 75, 60.5], [24, 75, 56.8], [45, 75, 60.35],
  ]) near(top(x, d).y, y)
  assert.equal(top(44, 21), undefined)
  assert.equal(top(55, 28), undefined)
  near(top(55, 39).y, 49.2)
})
