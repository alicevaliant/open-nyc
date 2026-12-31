import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2114843.js'
import spec from '../../../surveys/2114843.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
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
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-8)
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

test('Van Cortlandt House: five recessed transom lights above a narrower door and low side ledges', () => {
  const x = 8.45
  for (let i = -2; i <= 2; i++) {
    const pane = front(x + i * 0.332, 3.75)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -0.095)
    if (i < 2) near(front(x + (i + 0.5) * 0.332, 3.75).z, -0.04)
  }
  for (const s of [-1, 1]) {
    near(front(x + s * 0.5, 2.2).z, -0.03)
    near(front(x + s * 0.67, 2.2).z, 0.158)
    near(front(x + s * 1.18, 2.2).z, 0.063)
    near(front(x + s * 1.18, 1.36).z, 1.398)
  }
})

test('Van Cortlandt House: three dormer fields behind their projecting rakes and horizontal trim', () => {
  for (const x of [3.58, 8.39, 13.342]) {
    near(front(x, 10.67).z, 0.25)
    near(front(x, 10.485).z, 0.344)
    for (const s of [-1, 1]) near(front(x + s * 0.42, 10.67).z, 0.327)
  }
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
