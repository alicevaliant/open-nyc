import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047595.js'
import spec from '../surveys/1047595.json' with { type: 'json' }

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
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('955 Park Avenue: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Park Avenue: H-plan courts stay open below both wings and the raised cap', () => {
  for (const x of [2, 21.3]) {
    close(top(x, 3.1).y, 43.83)
    close(top(x, 22.3).y, 43.83)
    assert.equal(top(x, 10), undefined)
  }
  close(top(6.5, 10.4).y, 43.83)
  close(top(11.5, 12.3).y, 49.84)
  close(top(16, 16.2).y, 46.88)
  assert.ok(top(12.66, 21.35).y > 53)
  assert.ok(top(14.1, 21.35).y < 52.32)
})

test('Park front: five single lights flanked by pairs, pilasters, twin lunettes and canopy', () => {
  for (const y of [8.8, 11.27, 21.15, 35.06, 39.17]) {
    for (const x of [6.68, 9.26, 11.85, 14.43, 17.02]) {
      const hit = front(x, y)
      close(hit.z, 0.165)
      assert.equal(hit.kind, 9.375)
    }
    for (const x of [2.57, 21.13]) {
      close(front(x, y).z, 0.055)
      for (const dx of [-0.57, 0.57]) assert.equal(front(x + dx, y).kind, 9.375)
    }
  }
  for (const x of [2.57, 21.13]) {
    for (const dx of [-0.56, 0.56]) assert.equal(front(x + dx, 43.14).kind, 9.375)
    close(front(x, 43.21).z, -0.064)
  }
  close(front(10.56, 35.2).z, -0.17)
  close(front(10.56, 25.2).z, 0)
  close(top(12.5, -0.7).y, 4.05)
  assert.ok(top(12.5, -2.7).y > 3.25)
  assert.equal(top(12.5, -3.22), undefined)
})
