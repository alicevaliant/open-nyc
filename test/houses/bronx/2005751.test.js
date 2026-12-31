import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2005751.js'
import spec from '../../../surveys/2005751.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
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

test('St. Athanasius: only the exact street polygon selects the illustrated mesh', () => {
  const key = spec.tile.join('-'), study = studiesFor(spec.tile.join(','))
  const { building } = loadHouseTile(key)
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
  assertTriangleAreas(points, index, 1e-8)
})

test('Tiffany Street: three paired doors under gables, four lancets and broad steps', () => {
  for (const x of [8.12, 11.7, 15.28]) {
    for (const sign of [-1, 1]) near(front(x + sign * 0.405, 2).z, 0.108)
    near(front(x, 4.6).z, -0.02)
    near(above(x, 0.11).y, 9.01)
  }
  for (const x of [3.21, 20.15]) {
    for (const c of [x - 0.49, x + 0.49]) assert.equal(front(c, 3.12).kind, 9.375)
  }
  for (let i = 0; i < 4; i++) near(above(11, -0.5 - i * 0.29).y, 0.72 - i * 0.18)
  assert.equal(above(11, -1.6), undefined)
})

test('Tiffany Street: folded arch orders, inset gable fields and six projecting jamb bases', () => {
  for (const x of [8.12, 11.7, 15.28]) {
    for (const side of [-1, 1]) {
      const jamb = x + side * 1.15
      near(front(jamb, 1.02).z, 0.4)
      near(front(jamb, 2.4).z, 0.23)
      near(front(x + side * 0.55, 6.4).z, 0.32) // rake
    }
    near(front(x, 4.01).z, 0.095) // ledge below the blind tympanum
    near(front(x, 5.4).z, 0.15)
    near(front(x, 5.64).z, 0.23)
    near(front(x, 5.9).z, 0.31)
    near(front(x, 6.4).z, -0.08) // recessed between the two rakes
  }
})

test('Unequal tower crosses; shallow transverse roof pitch and both lowered rear corners', () => {
  near(above(3.1, 3.05).y, 14.91)
  near(above(20.4, 3.05).y, 14.01)
  for (const x of [2, 11.5, 21]) {
    for (const d of [15, 35]) {
      const drop = d === 35 && x !== 11.5 ? 2.85 : 0
      near(above(x - 0.848 * d / 38.735, d).y, 10.3 - 0.25 * Math.abs(x - 11.5) - drop)
    }
  }
})
