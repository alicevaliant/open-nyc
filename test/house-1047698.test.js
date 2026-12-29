import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047698.js'
import spec from '../surveys/1047698.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
const [[a, b], [c, d]] = spec.ring
const length = Math.hypot(c - a, d - b), u = (c - a) / length, v = (d - b) / length
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const t = ray.origin.distanceTo(p)
    if (t < distance) {
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[a * 3 + 2] }
      distance = t
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, depth) => probe([x, 40, depth], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1015 Park Avenue: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Park Avenue: deck returns after the court; front gable and raised inner cap are distinct', () => {
  for (const [x, d, h] of [[5, 6, 17.04], [5.5, 22, 17.04], [4.17, -0.03, 19.05], [4.14, 13, 20.68]]) {
    close(top(x, d).y, h)
  }
  assert.ok(top(6.51, 0.7).y < 15.75)
  assert.ok(top(6.51, 3).y > 16.95)
  assert.ok(top(1.7, 6).y < 16)
  assert.ok(top(2.5, 20).y < 16)
  assert.equal(top(2.35, 14), undefined)
  assert.equal(top(4.26, 16), undefined)
  assert.ok(top(6.09, 16).y > 16)
})

test('Park Avenue: barred lower openings, sash, balcony, fanlights and open arched slot', () => {
  for (const x of [2.28, 6.21]) {
    for (const y of [2.46, 6.41, 10.37]) {
      const hit = front(x + 0.14, y)
      close(hit.z, 0.148)
      assert.equal(hit.kind, 9.375)
    }
    close(front(x, 0.72).z, -0.14)
    close(front(x, 5.28).z, -1.01)
    assert.equal(front(x, 14.17).kind, 9.375)
  }
  close(front(4.16, 18.4).z, -0.05)
  assert.ok(front(4.16, 17.8).z > 10)
})
