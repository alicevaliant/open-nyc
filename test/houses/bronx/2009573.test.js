import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2009573.js'
import spec from '../../../surveys/2009573.json' with { type: 'json' }

const { position, index, detail, tint } = packHouse(draw, spec)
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
      hit = { y: p.y, z: p.z, kind: detail[3 * a + 2], green: tint[3 * a + 1] }
    }
  }
  return hit
}
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const above = (x, d) => probe([x, 22, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Tremont Library: only the exact street polygon selects the illustrated mesh', () => {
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
  assertTriangleAreas(points, index, 1e-8)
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

test('Tremont: curved sash returns and three stepped keystones under each sill course', () => {
  for (const x of [2.35, 7.05, 10.43, 13.84, 17.39, 20.86]) {
    const z = x === 2.35 ? -0.145 : 0
    if (x !== 13.84) {
      near(front(x, 4.72).z, z - 0.14)
      near(front(x, 4.66).z, z - 0.25)
      assert.ok(front(x, 3.45).green > front(x, 3.05).green)
    }
    near(front(x, 5.13).z, z + 0.195)
    for (const dx of [-0.175, 0.175]) near(front(x + dx, 5.13).z, z + 0.155)
    near(front(x, 10.82).z, z + 0.18)
  }
  // Centre of the pier between the second and third lights, then the tooth gap.
  near(front(8.74, 10.82).z, 0.21)
  near(front(8.80, 10.82).z, 0.12)
  near(front(8.74, 5.8).z, 0.072)
  assert.equal(front(8.74, 6.1).kind, 0.125)
})

test('Tremont: the upper light above the entrance has the highest glazing break', () => {
  for (const [x, y] of [[2.35, 6.76], [7.05, 6.58], [10.43, 6.8], [13.84, 8.68]]) {
    const low = front(x, y - 0.1), high = front(x, y + 0.1)
    near(high.z, low.z)
    assert.ok(high.green > low.green)
  }
  for (const x of [17.39, 20.86]) assert.equal(front(x, 6.7).green, front(x, 8.78).green)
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
