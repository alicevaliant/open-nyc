import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057367.json' with { type: 'json' }

const tile = new URL('../public/harbor/14-4825-6154.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 1057367)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Broadway Presbyterian Church uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('nave pitch, rear step and pierced belfry retain distinct measured levels', () => {
  near(top(11.02, 14).y, 19.55)
  near(top(6.02, 14).y, 16.685)
  near(top(16.02, 14).y, 16.685)
  assert.equal(top(11, 14).kind, 5)
  near(front(17.42, 15.05).depth, 0.28)
  near(top(4, 33).y, 13.65)
  near(top(17, 33).y, 12.41)
  near(top(26, 24).y, 12.405)
  assert.equal(top(26, 18), undefined)
  near(top(3, 3).y, 28.92)
  assert.ok(top(5.94, -0.24).y > 34)
  assert.ok(top(0.08, -0.24).y > 32.56)
})

test('paired daylight openings, recessed great window, three red doors and steps on Broadway', () => {
  for (const x of [1.755, 4.065]) {
    near(front(x, 19).depth, -0.389)
    assert.equal(front(x + 0.43, 19), undefined)
  }
  for (const x of [8.82, 11.02, 13.22]) near(front(x + 0.45, 1.3).depth, 0.124)
  for (const x of [8.88, 11.3, 13.16]) {
    assert.equal(front(x, 8).kind, 9.375)
    near(front(x, 8).depth, 0.14)
  }
  near(front(11.02, 16.23).depth, -0.275)
  near(top(11, -0.97).y, 0.16)
})
