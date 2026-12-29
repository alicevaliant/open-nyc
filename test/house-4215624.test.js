import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { wallStyle } from '../src/facades.js'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-4215624.js'
import spec from '../surveys/4215624.json' with { type: 'json' }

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

test('Jamaica Avenue: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Jamaica Avenue: measured roof behind the stepped parapet and separate rear masses', () => {
  for (const [x, z, h] of [[2, 14, 21.69], [1, 2, 21.69], [6, 31, 21.69], [7, 0.15, 23.6],
    [0.22, 0.15, 22.9], [7, 12, 23.12], [2, 30, 25.14], [14, 20, 24.43],
    [13, 28, 24.26], [13, 36, 25.72]]) close(top(x, z).y, h)
  assert.equal(top(16, 12), undefined)
})

test('Jamaica Avenue: three vertical groups of four cut openings, narrower center above first row', () => {
  for (const x of [1.55, 7.51, 12.45]) {
    for (const y of [8.34, 12.27, 16.23, 20.07]) {
      const hit = front(x, y)
      assert.equal(hit.kind, 9.375, `${x}, ${y}`)
      close(hit.z, 0.145)
    }
  }
  assert.equal(front(8.55, 8.39).kind, 9.375)
  close(front(8.55, 12.46).z, 0)
  close(front(7.65, 14.07).z, -0.232)
  close(front(5.39, 17.28).z, -0.077)
  close(front(5.39, 19.19).z, 0)
  assert.equal(wallStyle(front(10.6, 2).kind).style, 'shop')
  assert.equal(wallStyle(probe([-3, 1.87, 15], [1, 0, 0]).kind).style, 'shop')
})
