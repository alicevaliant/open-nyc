import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/5083022.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const part = [...features(tile.building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const parts = classifyRings(part.loadGeometry()).filter((rings) => study(part, rings, 5083022))
assert.equal(parts.length, 1)
const [rings] = parts
const batch = new Batch()
study(part, rings, 5083022)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[a, b], , , , , [c, d]] = spec.ring
const w = Math.hypot(c - a, d - b), u = (c - a) / w, v = (d - b) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

test('5083022 requires both its city ID and its exact mapped outline', () => {
  assert.equal(study(part, rings, 0), undefined)
  const changed = structuredClone(rings)
  changed[0][1].x++
  assert.equal(study(part, changed, spec.bin), undefined)
})

test('5083022 stays bounded with no triangles collapsed by float packing', () => {
  assert.ok(index.length < 8000 * 3)
  for (const { x, y, z } of points) assert.ok(x > -0.11 && x < 17.85 && y > -0.54 && y < 9.24 && z > -9.56 && z < 9.73)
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

test('three distinct ridges, three stacks and the low continuous rear roof', () => {
  near(top(2.6, -2.19), 7.01)
  near(top(7.2, -2.19), 8.05)
  near(top(15.8, -2.19), 6.36)
  near(top(8.84, -0.83), 7.05, 0.014)
  near(top(10, -7.23), 4.675)
  near(top(0.6, -1.9), 8.14)
  near(top(12.45, -1.95), 9.23)
  near(top(17.17, -2.1), 7.46)
})

test('Amboy porch posts stand clear of the entry and divided sashes', () => {
  for (const x of [5.08, 7.59, 10.12, 12.6]) near(hit(x, 3.2, 4).z, 2.213)
  near(hit(6.14, 3.35, 3).z, -0.22)
  for (const x of [1.21, 9.04, 11.34, 14.35]) {
    const pane = hit(x, 3.21, 3)
    near(pane.z, -0.11)
    assert.equal(pane.kind, 9.375)
  }
  for (const x of [6.6, 8.87, 11.19]) assert.equal(hit(x, 5.57, 3).kind, 9.25)
  near(top(6.14, 2.18), 4.525)
})

test('the raised lawn ends before the pavement, with a lower stair cut at the right', () => {
  near(top(12.2, 9.42), 0.96)
  near(top(15.8, 9.42), 0.16)
  near(top(15.8, 8.85), 0.48)
  assert.equal(top(15.8, 9.82), undefined)
})
