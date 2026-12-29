import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-2000229.js'
import spec from '../surveys/2000229.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded west seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 15067 * TILE / 4096
  const z = position[i + 2] + 23053 * TILE / 4096
  vertices.push(new Vector3((2 * x + z) / Math.sqrt(5), position[i + 1] + 0.68, (x - 2 * z) / Math.sqrt(5)))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 18, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('417 East 136th matches its exact polygon in a shared map feature', () => {
  assert.equal(spec.bin, 2000229)
  assert.deepEqual(spec.tile, [4827, 6154])
  const path = new URL('../public/harbor/14-4827-6154.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(path)))
  const rings = []
  for (const f of features(building)) {
    if (f.id !== spec.feature) continue
    for (const ring of f.loadGeometry()) {
      const points = ring.slice(0, -1).map(({ x, y }) => [x + 12288, y - 24576]).reverse()
      const start = points.findIndex(([x, y]) => x === 15067 && y === -23053)
      if (start >= 0) rings.push([...points.slice(start), ...points.slice(0, start)])
    }
  }
  assert.deepEqual(rings, [spec.ring])
})

test('single descending deck behind high coping with two high groups at the 415 side only', () => {
  near(top(2.53, 0.1).y, 14.67)
  for (const [d, h] of [[1, 13.111], [6, 12.884], [12, 12.611]]) {
    const deck = top(2.53, d)
    assert.equal(deck.kind, 5)
    near(deck.y, h)
  }
  near(top(0.21, 1.45).y, 14.67)
  near(top(0.56, 10).y, 14.31)
  assert.ok(top(5.25, 10).y < 13.3)
  assert.equal(top(2.53, 12.36), undefined)
})

test('deep door and transom, separate round parlor lights and rectangular upper sashes', () => {
  near(front(1.04, 4.8).d, 0.43)
  near(front(1.04, 3.57).d, 0.43)
  near(front(1.04, 5.45).d, -0.129)
  for (const x of [2.88, 4.17]) {
    near(front(x, 5.13).d, 0.21)
    near(front(x, 5.56).d, -0.155)
    near(front(x, 1.4).d, 0.04)
    assert.ok(front(x + 0.05, 1.4).d > 0.18)
  }
  assert.ok(Math.abs(front(3.52, 4.12).d) < 0.009)
  for (const x of [0.95, 2.53, 4.11]) {
    for (const y of [7.12, 10.51]) {
      const sash = front(x + 0.043, y)
      near(sash.d, 0.177)
      assert.ok([9.25, 9.375].includes(sash.kind))
    }
    const fan = front(x, 12.27)
    assert.ok(fan.kind === 0 && fan.d > 0.05)
  }
  assert.ok(front(2.53, 8.84).d > 0.1)
  assert.ok(front(0.95, 8.84).d <= 0.001)
  assert.ok(front(2.53, 9.42).d < -0.12)
})

test('different corbel and scallop rhythms above three blind panels', () => {
  for (let i = 0; i < 12; i++) {
    const x = 0.224 + i * 0.4182
    near(front(x, 13.13).d, -0.114)
    assert.ok(front(x + 0.16, 13.13).d > -0.01)
  }
  for (let i = 0; i < 13; i++) {
    const x = 0.015 + i * 0.386
    near(front(x + 0.03, 13.89).d, -0.214)
    near(front(x + 0.193, 13.89).d, -0.085)
  }
})

test('twelve rises, ironwork either side, clear foot and no overrun into the next lot', () => {
  near(top(1.04, -0.51).y, 2.39)
  for (let i = 1; i < 12; i++) near(top(1.04, -0.78 - (i - 0.5) * 0.253).y, (12 - i) * 2.39 / 12)
  for (const x of [0.113, 1.996]) assert.ok(top(x, -1.44).y > 2.4)
  assert.equal(top(1.04, -3.61), undefined)
  assert.ok(top(4.15, -3.42).y > 0.94)
  for (const { x, y, z: d } of vertices) {
    assert.ok(y >= -0.601 && y <= 14.671 && d >= -3.59 && d < 12.348)
    if (d >= 0) assert.ok(x - d * 2 / 61 >= -0.001 && x - d * 2 / 61 < 5.061)
    // Neighbor 419 has a slightly different street tangent (10,6).
    else assert.ok(x >= -0.001 && x - d / 13 < 5.061)
  }
  assert.ok(index.length / 3 < 8000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(tri.getArea() > 1e-8)
  }
})
