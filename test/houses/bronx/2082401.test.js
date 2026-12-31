import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2082401.js'
import spec from '../../../surveys/2082401.json' with { type: 'json' }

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

test('West verge: both lobed piercings and shoulder eyes expose the siding through a raised board', () => {
  for (const sign of [-1, 1]) {
    const verge = (u, v) => front(5.78 + sign * u, 9.78 - v).z
    assert.ok(verge(0.36, 1.25) < 0.02)
    near(verge(0.36, 1.59), 0.31)
    assert.ok(verge(1.68, 2.39) < 0.02)
    near(verge(1.68, 2.55), 0.31)
  }
})

test('Bay: stepped lights, divided return, paired supports and a peaked central head', () => {
  const end = (d, h) => probe([20, h, -d], [-1, 0, 0])
  const upper = end(2.81, 3.56)
  near(upper.x, 15.59)
  assert.equal(upper.kind, 9.375)
  near(end(3.2, 3.56).x, 15.7)
  near(front(14.89, 3.56).z, -1.99)
  near(front(14.89, 3.68).z, -1.96)
  for (const d of [3.4, 4.82]) {
    near(end(d - 0.066, 3.56).x, 15.71)
    near(end(d, 3.56).x, 15.47)
    near(end(d + 0.066, 3.56).x, 15.71)
  }
  near(end(4.11, 4.12).x, 15.71)
  near(end(4.11, 4.2).x, 15.76)
})

test('Porch return: a post at the house and open truss above the tie', () => {
  const end = (d, h) => probe([14.2, h, -d], [-1, 0, 0])
  near(end(1.45, 2.7).x, 13.965)
  near(end(0.6, 4.02).x, 13.96)
  near(end(0.75, 4.1).x, 13.97)
  assert.ok(end(0.64, 4.1).x < 13)
})
