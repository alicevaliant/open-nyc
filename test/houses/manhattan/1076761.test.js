import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/manhattan/1076761.js'
import spec from '../../../surveys/1076761.json' with { type: 'json' }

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
const above = (x, d) => probe([x, 35, -d], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('16 Chittenden Avenue: only the exact street polygon selects the illustrated mesh', () => {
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
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-8)
})

test('Northeast wall: stepped small lights, arch clearance and cantilever', () => {
  for (const [x,y] of [[5.6,19.9], [12.74,20], [18.22,20.3], [5,22.6], [7.9,22.58], [9.8,24.55], [4,25.4]]) {
    const pane = front(x,y)
    assert.equal(pane.kind,9.375)
    near(pane.z,-0.132)
  }
  assert.equal(front(9.45,12),undefined)
  near(front(9.45,13.5).z,0)
  near(front(14,6).z,0)
  assert.equal(front(18.5,10),undefined)
  near(front(18.5,15.1).z,-0.14)
})

test('River façade: four window groups, two roof terraces and a cross gable', () => {
  for (const [d,y] of [[2.3,17.8], [3.3,20.4], [1.5,22.5], [4,22.5]]) {
    assert.equal(probe([25,y,-d], [-1,0,0]).kind,9.375)
  }
  for (const x of [2,16]) near(above(x,2).y,23.6)
  near(above(8.21,2).y,27.59)
  near(above(5.78,2).y,26.77)
  near(above(10.325,2).y,26.855)
})

test('River corner: tall open guard on a projecting platform, low window baskets and split side lights', () => {
  near(above(18.5,6.2).y,19.37)
  near(above(18.5,6.72).y,20.57)
  assert.equal(above(18.5,6.85),undefined)
  const side = (x,y) => probe([x,y,-8], [0,0,1])
  near(side(18.815,20).z,-6.747)
  assert.ok(side(18.91,20).z > -5.1) // through the pickets to the rear wall
  const river = (d,y) => probe([25,y,-d], [-1,0,0]).kind
  assert.equal(river(3.3,19.79),0) // low guard
  assert.equal(river(3.3,20.295),9.375) // uninterrupted central light
  for (const d of [2.22,4.23]) {
    assert.equal(river(d,20.295),0)
    assert.equal(river(d,20.49),9.375)
  }
})
