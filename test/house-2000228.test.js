import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2000228.js'
import spec from '../surveys/2000228.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
// East 136th Street, from the party line with the pink house. +z out, +x toward 421.
const points = []
const span = Math.hypot(10, 6)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 15077 * TILE / 4096
  const z = position[i + 2] + 23048 * TILE / 4096
  points.push(new Vector3((10 * x + 6 * z) / span, position[i + 1] + 0.68, (10 * z - 6 * x) / span))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 16) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('419 East 136th: six sash with offset leaves below a pediment and a round hood', () => {
  for (const [sill, xs] of [[6.68, [1.08, 2.67, 4.26]], [9.98, [1.095, 2.665, 4.235]]]) {
    for (const x of xs) {
      const lower = front(x, sill + 0.44), upper = front(x, sill + 1.28)
      assert.equal(lower.kind, 9.375)
      near(lower.z, -0.158)
      assert.ok(upper.kind > 9.1)
      near(upper.z, -0.195)
      near(front(x, sill - 0.046).z, sill < 7 ? 0.144 : 0.139)
      assert.ok(front(x - 0.55, sill + 0.635).z >= -0.001)
    }
  }
  near(front(2.67, 9.142).z, 0.173)
  assert.ok(front(2.65, 12.137).z < -0.1)
  near(front(2.65, 12.508).z, 0.15)
  // Rusticated key: raised facets above a flat red ground.
  near(front(1.08, 9.069).z, 0.15)
  assert.ok(front(1.08, 8.838).z > 0.16)
})

test('open black grillwork over two cellar lights and one wide segmental parlor arch', () => {
  for (const x of [3.08, 4.3]) {
    near(front(x, 1.33).z, -0.037)
    near(front(x + 0.052, 1.33).z, -0.22)
  }
  near(front(3.71, 4.65).z, -0.008)
  near(front(2.93, 4.65).z, -0.037)
  near(front(2.98, 4.65).z, -0.235)
  assert.ok(front(3.71, 5.485).z < -0.1)
  near(front(4.562, 5.485).z, 0.047)
  near(front(3.71, 6.027).z, 0.131)
})

test('419 raised stoop: 13 rises, both handrails, door well behind barred transom and wall lamp', () => {
  for (let i = 0; i < 13; i++) {
    near(above(1.095, 0.47 + 0.27 * i, 4).y, (13 - i) * 2.42 / 13)
  }
  for (const x of [0.291, 2.22]) {
    near(above(x, 2.079).y, 2.42 - 5.5 * 2.42 / 13 + 0.92)
  }
  near(front(0.92, 3.116).z, -0.478)
  near(front(1.09, 4.857).z, -0.086)
  assert.equal(front(1.135, 4.857).kind, 9.25)
  near(front(1.135, 4.857).z, -0.594)
  assert.equal(front(2.08, 4.42).kind, 9)
  assert.equal(above(1.1, 4), undefined)
  assert.equal(above(3.5, 0.5), undefined)
})

test('twelve corbels and raised metal cap in front of the falling roof and left stacks', () => {
  const pitch = (5.278117 - 0.011) / 12
  for (let i = 1; i <= 12; i++) {
    near(front(0.011 + (i - 0.5) * pitch, 13.069).z, 0.019)
    near(front(i * pitch, 13.069).z, 0.162)
  }
  near(above(2.5, -0.1).y, 14.64)
  for (const x of [0.64, 2.62, 4.5]) {
    for (const d of [0.42, 3, 7.5, 11, 12.31]) {
      const hit = above(x, -d)
      near(hit.y, 13.093941 - 0.039679 * d)
      assert.equal(hit.kind, 5)
    }
    assert.equal(above(x, -12.36), undefined)
  }
  near(above(0.158, -1.53).y, 14.585)
  near(above(-0.22, -9.38).y, 15.12)
  near(above(-0.15, -10.25).y, 14.5)
})

test('the whole packed mesh stays between the skew seams of 417 and 421', () => {
  for (const { x, y, z } of points) {
    const a = x - 0.543336 * z / 12.341479
    assert.ok(a > -0.001 && a < 5.27912)
    assert.ok(y > -0.601 && y < 15.121 && z > -12.343 && z < 3.887)
    if (z > 0.3) assert.ok(x > 0.204 && x < 2.304 && y < 3.41)
  }
  assert.ok(index.length / 3 < 9500)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})
