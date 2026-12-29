import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/5106984.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const part = [...features(tile.building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const parts = classifyRings(part.loadGeometry()).filter((rings) => study(part, rings, 5106984))
assert.equal(parts.length, 1)
const [rings] = parts
const batch = new Batch()
study(part, rings, 5106984)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[a, b], , , , , [c, d]] = spec.ring
const w = Math.hypot(c - a, d - b), u = (c - a) / w, v = (d - b) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

test('5106984 requires both its city ID and its exact mapped outline', () => {
  assert.equal(study(part, rings, 0), undefined)
  const changed = structuredClone(rings)
  changed[0][1].x++
  assert.equal(study(part, changed, spec.bin), undefined)
})

test('5106984 stays bounded with no triangles collapsed by float packing', () => {
  assert.ok(index.length < 8000 * 3)
  for (const { x, y, z } of points) assert.ok(x > -0.75 && x < 12.8 && y > -0.56 && y < 17.86 && z > -24.1 && z < 4.12)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

function hit(x, y, z, vertical = false) {
  const ray = new Ray(new Vector3(x, y, z), vertical ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, z: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
const top = (x, z) => hit(x, 20, z, true)?.y
function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('the transverse roof and rear ridge meet under a raised drum and rounded cap', () => {
  near(top(6.1, -3.76), 17.84)
  near(top(6.1, -1.76), 16.46, 0.08)
  near(top(6.1, -0.51), 14.66, 0.04)
  near(top(1, -3.84), 10.9)
  near(top(6.04, -17.6), 11.75)
  near(top(3.1, -17.6), 10.58, 0.03)
  near(top(6.14, 2.2), 10.88)
  near(top(4.05, 2.2), 10)
  assert.equal(top(6.04, -24.4), undefined)
})

test('the tall round heads and oculus reveal recessed glass instead of painted wall', () => {
  for (const x of [1.2, 10.91]) {
    for (const y of [6.21, 2.9]) {
      const p = hit(x + 0.08, y, 4)
      assert.equal(p.kind, 9.375)
      near(p.z, -0.12)
    }
    near(hit(x, 6.42, 4).z, 0.047)
    assert.ok(hit(x + 0.5, 6.35, 4).z >= -0.002)
  }
  near(hit(6.08, 5.75, 4).z, -0.12)
  near(hit(6.08, 2.55, 4).z, -0.31)
  near(hit(4.45, 2.55, 4).z, 0.08)
})

test('open stair climbs between two free-standing tapered columns', () => {
  for (const x of [2.99, 9.29]) {
    near(hit(x, 2.1, 4).z, 2.234)
    near(hit(x, 6.42, 4).z, 2.196)
    assert.ok(hit(x + 0.28, 2.1, 4).z < 2.15)
  }
  near(hit(6.08, 1.9, 4).z, -0.31)
  near(top(6, 3.99), 0.116)
  near(top(6, 3.43), 0.42)
  near(top(6, 2.71), 0.876)
  near(hit(6, 6, 2, true).y, 1.18)
})
