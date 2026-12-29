import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2082401.js'
import spec from '../surveys/2082401.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d < distance) {
      distance = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 22, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('175 Belden Street: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const file = new URL(`../public/harbor/14-${key}.gz`, import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  let matches = 0
  for (let i = 0; i < building.length; i++) {
    const f = building.feature(i)
    if (f.id !== spec.feature) continue
    for (const rings of classifyRings(f.loadGeometry())) {
      if (!study(f, rings, spec.bin)) continue
      matches++
      assert.equal(study(f, rings, 0), undefined)
      rings[0][1].x++
      assert.equal(study(f, rings, spec.bin), undefined)
    }
  }
  assert.equal(matches, 1)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('West wing, dormer pair, recessed porch and raised flight', () => {
  near(front(5.92, 5.29).z, 0.16)
  for (const x of [10.95, 11.71]) {
    const light = front(x, 5.36)
    assert.equal(light.kind, 9.375)
    near(light.z, -1.35)
  }
  near(front(11.09, 3.1).z, -1.34)
  near(front(13.88, 2.56).z, 0.035)
  for (let i = 0; i < 8; i++) near(above(10.18, -0.25 - i * 0.265).y, (8 - i) * 1.41 / 8 + 0.01)
  assert.equal(above(10.18, -2.5), undefined)
})

test('Street end: three projecting lights and a high crossed rail, clear of the upper pair', () => {
  const end = (d, h) => probe([20, h, -d], [-1, 0, 0])
  for (const d of [2.81, 4.11, 5.41]) near(end(d, 2.56).x, 15.63)
  near(end(5.96, 5.54).x, 15.566)
  for (const d of [3.86, 4.62]) near(end(d, 5.74).x, 14.58)
})

test('Two perpendicular ridges, short gable and distinct upper projections', () => {
  near(above(5.78, 5).y, 9.805)
  near(above(10.14, 4.24).y, 9.495)
  near(above(11.33, 1.79).y, 8.395)
  near(above(11.4, 4.35).y, 10.93)
  near(above(1.34, 4.25).y, 6.96)
  assert.equal(above(12.2, 8.7), undefined)
})
