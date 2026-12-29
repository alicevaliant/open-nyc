import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2063175.js'
import spec from '../surveys/2063175.json' with { type: 'json' }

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
const above = (x, d) => probe([x, 22, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Wakefield Library: only the exact street polygon selects the illustrated mesh', () => {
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

test('Wakefield: slightly wider and taller fanlit entrance between the six reading-room arches', () => {
  for (const x of [3.17, 7.04, 10.94, 20.91, 24.72, 28.6]) {
    for (const y of [3.52, 5.87]) {
      const pane = front(x + 0.213, y)
      near(pane.z, -0.18)
      assert.equal(pane.kind, 9.375)
    }
    near(front(x + 0.675, 6.19).z, 0)
    near(front(x, 2.811).z, 0.14)
  }
  near(front(16.23, 5.344).z, -0.114)
  near(front(15.95, 3.06).z, 0.024)
  near(front(15.85, 7.99).z, 0.239)
  near(above(15.87, -0.75).y, 1.98)
  for (let i = 0; i < 11; i++) near(above(15.94, -1.19 - 0.292 * i).y, 1.815 - 0.165 * i)
})

test('Wakefield: raised centre surface, unequal wings and clear rear court', () => {
  for (const [x, d] of [[8, 3], [4, 20], [30, 24]]) near(above(x, d).y, 7.36)
  near(above(15, 11).y, 9.15)
  near(above(15, 14).y, 9.15)
  near(above(7, 8).y, 9.64)
  near(above(25, 17).y, 9.68)
  assert.equal(above(15, 16), undefined)
  assert.equal(above(4, 24), undefined)
})
