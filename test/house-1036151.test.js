import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1036151.js'
import spec from '../surveys/1036151.json' with { type: 'json' }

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

test('125 Park Avenue: nondegenerate geometry within study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Park Avenue south pavilion: six lights per row with recessed central pair', () => {
  for (const y of [22.25, 47.45, 69.05]) {
    for (const x of [2.77, 4.36, 15.29, 17.28]) {
      assert.equal(front(x, y).kind, 9.375)
      near(front(x, y).depth, -0.035)
    }
    for (const x of [8.63, 11.4]) {
      assert.equal(front(x, y).kind, 9.375)
      near(front(x, y).depth, 0.29)
    }
    near(front(6.27, y).depth, -0.18)
  }
  near(front(10, 10.03).depth, 0.92)
  for (const x of [8.31, 11.76]) near(front(x, 80.68).depth, 0.48)
  near(front(10.02, 79.52).depth, 0)
  near(front(7.95, 81.7).depth, 0)
})

test('outer deck stops at the retained low part, without copying the setback levels', () => {
  for (const [x, d] of [[7, 0.9], [-30, 1.2], [-10, 22], [3, 38]]) near(top(x, d).y, 86.65)
  assert.equal(top(-8, 8), undefined)
  assert.equal(top(21, 5), undefined)
  assert.equal(top(-10, 18.1), undefined)
})
