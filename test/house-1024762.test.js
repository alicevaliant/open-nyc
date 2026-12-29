import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1024762.js'
import spec from '../surveys/1024762.json' with { type: 'json' }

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
      hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 52, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('220 West 48th Street: only the exact street polygon selects the illustrated mesh', () => {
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
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('Three recessed tall lights, two blind niches and five attic pairs', () => {
  for (const x of [11.19, 15.45, 19.81]) {
    const pane = front(x + 0.2, 7.2)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -0.3)
    near(front(x, 10.54).z, 0.32)
  }
  for (const x of [6.79, 24.12]) {
    near(front(x, 7.91).z, 0.044)
    near(front(x, 6.16).z, 0.33)
  }
  for (const x of [6.93, 11.19, 15.45, 19.74, 24]) {
    for (const dx of [-0.77, 0.77]) near(front(x + dx, 14.23).z, -0.3)
    near(front(x, 14.23).z, 0)
  }
  for (const x of [4.69, 8.97, 13.29, 17.6, 21.92, 26.14]) near(front(x + 0.05, 9.4).z, 0.32)
})

test('Separate entrance leaves, lit projecting canopy and step to the higher rear deck', () => {
  for (const x of [10.65, 11.69, 14.71, 16.22, 19.29, 20.48]) {
    near(front(x, 1.5).z, -0.49)
    assert.equal(front(x, 1.5).kind, 9.25)
  }
  near(above(15.45, -3.48).y, 4.57)
  assert.equal(above(15.45, -3.74), undefined)
  assert.equal(above(7, -2), undefined)
  near(above(2, 5).y, 12.98)
  near(above(15, 10).y, 16.29)
  near(above(14, 25).y, 20.71)
  near(above(14, 0.28).y, 17.2)
})
