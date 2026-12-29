import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2000677.js'
import spec from '../surveys/2000677.json' with { type: 'json' }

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

test('2792 Third Avenue: five recesses below the clerestory', () => {
  for (const x of [7.82,11.87,15.85,19.98,23.85]) {
    const hit = front(x+0.14, 4.6)
    near(hit.depth, 0.34)
    assert.equal(hit.kind, 9.375)
    near(front(x-1.31, 6.12).depth, 0)
    assert.ok(front(x+0.16, 7.45).depth > 0.24)
    assert.ok(front(x, 7.97).depth < 0)
    near(front(x, 14.4).depth, 0.37)
  }
})

test('2792 Third Avenue: separate lower roof, clerestory and two rear masses', () => {
  for (const [x,d,h] of [[1,5,12.1],[8,8,16.46],[15,18,12.1],[18.1,18.5,16.4],
    [19.5,16.2,19.98],[23,18,18.68],[28.8,13.7,12.1]]) near(top(x,d).h,h)
  assert.equal(top(-2.3,1), undefined)
})

test('2792 Third Avenue: the entrance spans the diagonal, not either street grid', () => {
  const u = 2.825296 / 4.999073, v = -4.124128 / 4.999073
  function portal(y) {
    const hit = probe([-2.825296 + 2.5*u + 3*v, y, 4.124128 + 2.5*v - 3*u], [-v,0,u])
    return (hit.depth - 4.124128 - 2.5*v) / u
  }
  near(portal(1.17), 0.21)
  near(portal(3.95), -0.35)
  near(portal(4.71), -0.39)
})

test('The packed study is finite and stays within the individual mesh limit', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
