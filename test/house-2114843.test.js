import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2114843.js'
import spec from '../surveys/2114843.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / span, v = (z1 - z0) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.9, u * z - v * x))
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
const above = (x, d) => probe([x, 22, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Van Cortlandt House Museum: only the exact street polygon selects the illustrated mesh', () => {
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
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('Van Cortlandt House: nine recessed double sashes under the three projecting dormers', () => {
  for (const x of [2.08, 5.12, 11.81, 14.88]) near(front(x + 0.132, 2.46).z, -0.145)
  for (const x of [2.08, 5.12, 8.45, 11.76, 14.8]) near(front(x - 0.13, 6.01).z, -0.145)
  for (const x of [3.58, 8.39, 13.342]) {
    const pane = front(x, 9.279)
    near(pane.z, 0.078)
    assert.equal(pane.kind, 9.375)
    near(above(x, 0.581).y, 11.04)
  }
  near(front(8.49, 3.821).z, -0.095)
  near(above(8.45, -1.74 - 0.268 * 3).y, 0.42)
  near(above(8.45, -0.87).y, 4.6875)
})

test('Van Cortlandt House: folded hip, three high stacks, much lower link and rear ridge', () => {
  near(above(6.32, 4).y, 11.48)
  near(above(13.6, 10).y, 11.48)
  near(above(3.81, 6.94).y, 12.86)
  near(above(13.44, 6.9).y, 12.92)
  near(above(13.25, 15.89).y, 12.73)
  near(above(11.7, 20).y, 4.95)
  near(above(8.4, 27.24).y, 7.44)
  assert.equal(above(5.8, 13), undefined)
  assert.equal(above(16.1, 19), undefined)
})
