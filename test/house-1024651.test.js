import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1024651.js'
import spec from '../surveys/1024651.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('208 West 41st Street: finite mesh, no zero-area faces, within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('West 41st Street: flat-topped pitched hall, higher west volume and conic cap', () => {
  close(top(10, 3).y, 14.16)
  close(top(10, 14).y, 17.8)
  close(top(18, 24).y, 14.16)
  assert.ok(top(10, 6).y > 16.68 && top(10, 6).y < 16.9)
  assert.ok(top(12, 20).y > 16.8 && top(12, 20).y < 17)
  close(top(25, 3).y, 22.83)
  close(top(29, 8).y, 25.7)
  assert.ok(top(24.3, 23.25).y > 33.7)
  assert.equal(top(17, 28), undefined)
  close(top(24, 28).y, 17.22)
})

test('41st Street entrance: four recessed bays, deep canopy and two openwork rail heights', () => {
  for (const x of [6.42, 10.3, 14.38, 18.19]) {
    close(front(x, 1.41).z, 0.215)
    assert.equal(front(x, 1.41).kind, 9.375)
    close(front(x, 3.72).z, -3.8)
    close(front(x, 5.49).z, -1.81)
    close(front(x, 9.8).z, -1.81)
    close(top(x, -3.4).y, 4.24)
    close(top(x, -1.4).y, 12.53)
  }
  close(front(14.32, 7.93).z, -1.03)
  close(front(4.51, 7.34).z, 0)
  assert.equal(top(10, -3.95), undefined)
  assert.equal(top(21, -1.4), undefined)
})
