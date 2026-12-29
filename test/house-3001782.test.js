import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3001782.js'
import spec from '../surveys/3001782.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = [], span = Math.hypot(6, 15)
// Inward from the surveyed west edge, independently of the rendering frame.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1457 * TILE / 4096, z = position[i + 2] - 4297 * TILE / 4096
  points.push(new Vector3((-6 * x + 15 * z) / span, position[i + 1] + 0.68, (15 * x + 6 * z) / span))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, d, y = 20) => probe([x, y, d], [0, -1, 0])
const near = (actual, expected, tolerance = 0.001) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)

test('159 Willow: the southernmost front, not another part of the dormered pair', () => {
  assert.equal(spec.bin, 3001782)
  assert.deepEqual(spec.tile, [4824, 6161])
  const path = new URL('../public/harbor/14-4824-6161.gz', import.meta.url)
  const layers = decode(gunzipSync(readFileSync(path)))
  const part = [...features(layers.building)].find((f) => f.id === 33437190)
  assert.equal(part.id, spec.feature)
  const [ring] = part.loadGeometry()
  assert.deepEqual(spec.ring, ring.slice(0, -1).reverse().map(({ x, y }) => [x, y + 4096]))
  assert.deepEqual(spec.ring.slice(0, 2), [[1457, 4297], [1451, 4312]])
})

test('high lip, continuous three pitches, raised rear patches and unequal low rooms', () => {
  near(top(4.5, -0.3).y, 12.71)
  for (const [x, d, y] of [
    [3, 1, 12.22], [3, 6.55, 14.02], [3, 8.8, 13.15], [3, 12.52, 10.29],
    [4, 12.15, 11.88], [6, 12.15, 11.9], [2, 14.01, 7.98], [4, 14.01, 5.915],
  ]) {
    const hit = top(x, d)
    assert.equal(hit.kind, 5)
    near(hit.y, y, 0.02)
  }
  for (const [x, d, y] of [[0.46, 3.28, 15.58], [7, 3.15, 15.30], [0.77, 9.41, 15.32], [7.21, 9.31, 14.96]]) {
    near(top(x, d).y, y)
  }
  assert.equal(top(0.49, 16), undefined)
  assert.equal(top(6, 17.45), undefined)
})

test('all eight sash are recessed; short third tier, deep paneled door and narrow return vent', () => {
  const kinds = new Set()
  for (const [h, centers] of [[2.98, [3.69, 5.85]], [6.32, [1.62, 3.68, 5.82]], [9.67, [1.62, 3.68, 5.82]]]) {
    for (const x of centers) {
      const hit = front(x, h)
      near(hit.d, 0.18)
      kinds.add(hit.kind)
    }
  }
  assert.deepEqual(kinds, new Set([9.25, 9.375]))
  near(front(1.62, 10.20).d, 0.08)
  near(front(1.62, 9.31).d, -0.13)
  near(front(1.62, 11.14).d, -0.103)
  near(front(1.62, 8.89).d, 0, 0.01)
  near(front(1.00, 3.12).d, 0.472)
  near(front(1.15, 4.23).d, 0.226)
  const end = (d) => probe([8.2, 5.17, d], [-1, 0, 0]).x
  near(end(4.68), 7.282, 0.003)
  assert.ok(end(4.12) > end(4.68) + 0.12)
})

test('eight even rises and an open approach; solid work respects the party line and street', () => {
  near(top(1.2, -0.67, 3).y, 1.52)
  for (let i = 0; i < 7; i++) near(top(1.2, -1.06 - i * 0.258).y, 1.33 - i * 0.19)
  assert.equal(top(1.2, -3.16), undefined)
  assert.ok(top(2.195, -3.20).y > 1.5)
  assert.ok(index.length / 3 < 8000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.601 && y < 15.61 && z > -3.23 && z < 17.4)
    if (z < -0.414) assert.ok(y < 2.47)
    // Allow 9 mm of mortar on the exposed end wall only.
    assert.ok(x >= Math.max(0, z * 0.0483) - 0.001)
    assert.ok(x <= 7.322 + Math.max(0, z * 0.0244))
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
