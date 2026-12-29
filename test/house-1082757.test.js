import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1082757.js'
import spec from '../surveys/1082757.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 99, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('253 Broadway: Broadway corner, notched light court, high central and rear roofs', () => {
  near(top(8, 5).h, 55.87)
  near(top(5, 41).h, 55.87)
  near(top(18, 24).h, 61.65)
  near(top(15, 24).h, 66.83)
  near(top(28, 37).h, 58.61)
  assert.equal(top(19, 17), undefined)
  assert.equal(top(28, 28), undefined)
})

test('253 Broadway: protected frontage plane under deep recesses and seven double-light courses', () => {
  for (const x of [1.2, 3.12, 4.9, 11, 17, 19.5]) near(front(x, 2).depth, 0)
  for (const x of [3.44, 12.18, 19.18]) near(front(x, 9.18).depth, 1.34)
  for (const y of [20.82, 25.1, 29.51, 34, 38, 42.1, 45.67]) {
    for (const x of [2.68, 6.5, 7.58, 10.22, 11.3, 14.02, 15.02, 19.24]) {
      const p = front(x, y)
      near(p.depth, 0.31)
      assert.equal(p.kind, 9.375)
    }
    near(front(10.76, y).depth, 0.271)
  }
  near(front(10.17, 50.1).depth, 0.87)
  near(front(8, 55.65).depth, -1.37)
})

test('Murray Street: deep corner well and split lights beyond it', () => {
  const side = (d, y) => probe([-4, y, d], [1, 0, 0])
  for (const [d, y] of [[2.31, 8.52], [6.4, 7.89], [6.4, 11.41], [13.27, 25.69], [14.23, 25.69]]) {
    assert.equal(side(d, y).kind, 9.375)
  }
  assert.equal(side(6.4, 10.23).kind, 0)
})

test('253 Broadway: finite packed triangles within the individual study budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
