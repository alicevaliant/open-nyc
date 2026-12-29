import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-2009573.js'
import spec from '../surveys/2009573.json' with { type: 'json' }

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

test('Tremont Library: only the exact street polygon selects the illustrated mesh', () => {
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
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})

test('Washington Avenue: five inset arches and a deeper fourth-bay gate', () => {
  const centers = [2.35, 7.05, 10.43, 13.84, 17.39, 20.86]
  for (const [i, x] of centers.entries()) {
    const z = i === 0 ? -0.145 : 0
    near(front(x + 0.09, 7.19).z, z - 0.21)
    near(front(x + 0.91, 7.19).z, z + 0.09)
    near(front(x + 0.1, 6.34).z, z + 0.19)
    near(front(x, 5.47).z, z + 0.21)
    if (i === 3) continue
    near(front(x, 2.24).z, z - 0.25)
    near(front(x + 0.15, 4.58).z, z - 0.25)
    near(front(x + 0.74, 4.45).z, z + 0.075)
    near(front(x, 1.75).z, z + 0.18)
  }
  near(front(13.84, 1.41).z, -0.436)
  near(front(13.84, 3.25).z, -0.14)
  for (const x of [12, 15.68]) assert.equal(front(x, 3.64).kind, 9)
})

test('Tremont roof: depressed north recess, raised rear across the jog and projecting lip', () => {
  near(above(2.2, 11).y, 6.4)
  near(above(2.2, 17).y, 10.37)
  near(above(12, 4).y, 11.86327 - 0.00261 * 12 - 0.01802 * 4)
  near(above(9.2, 9.7).y, 13.5)
  near(above(10, 18.1).y, 13.32462 - 0.00053 * 10 + 0.08051 * 18.1)
  assert.equal(above(10, 19.3), undefined)
  near(above(13, 20).y, 13.32462 - 0.00053 * 13 + 0.08051 * 20)
  near(above(21.57, 20.3).y, 17.21)
  near(above(10, 0.23).y, 12.42)
  near(above(10, -0.54).y, 11.4)
  assert.equal(above(10, -0.6), undefined)
})
