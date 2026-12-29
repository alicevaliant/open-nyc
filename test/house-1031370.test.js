import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1031370.js'
import spec from '../surveys/1031370.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      result = { h: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('253 Central Park West: the two outer doubles frame pairs of single lights', () => {
  for (const x of [3.6,7.23,7.93,11,12.5,15.35,16,19.4,20.83,24.01,24.73,28.6]) {
    const hit = front(x, 22.22)
    assert.equal(hit.kind, 9.375)
    near(hit.depth, 0.19)
  }
  near(front(11.7, 22.22).depth, 0)
  near(front(7.01, 23.75).depth, -0.1)
  near(front(15.65, 14.48).depth, -0.49)
  near(front(15.65, 42.86).depth, -0.94)
  near(front(11.73, 42.86).depth, -0.7)
  for (const p of vertices) if (p.y < 2.35) assert.ok(p.z > -0.16)
})

test('253 Central Park West: separate roof islands and a cut-in light court', () => {
  for (const [x, d, h] of [[8,9,50.22],[10,10,43.39],[20,12,49.23],
    [8,20,49.23],[10,23,45.97],[17,31,45.91],[20,33,49.32]]) near(top(x, d).h, h)
  assert.equal(top(15, 19), undefined)
  assert.equal(top(24, 26), undefined)
})

test('The packed study is finite and stays within the individual mesh limit', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
