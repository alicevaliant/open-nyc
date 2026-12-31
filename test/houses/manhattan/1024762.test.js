import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/manhattan/1024762.js'
import spec from '../../../surveys/1024762.json' with { type: 'json' }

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
const above = (x, d) => probe([x, 52, -d], [0, -1, 0])
const below = (x, z, y = 1.6) => probe([x, y, z], [0, 1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('220 West 48th Street: only the exact street polygon selects the illustrated mesh', () => {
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
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-8)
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

test('Flutes cut into six shafts; round niche and pediment rims return to the wall', () => {
  for (const x of [4.69, 8.97, 13.29, 17.6, 21.92, 26.14]) {
    for (let i = -3; i <= 3; i++) {
      const axis = x + i * 0.108
      near(front(axis, 9.4).z, 0.29)
      near(front(axis + 0.05, 9.4).z, 0.32)
    }
  }
  for (const x of [6.79, 24.12]) {
    near(below(x, 0.1, 8).y, 8.66)
    near(below(x + 0.23, 0.1, 8).y, 8.2 + Math.sqrt(0.46 ** 2 - 0.23 ** 2))
  }
  for (const x of [11.19, 15.45, 19.81]) {
    near(below(x, 0.28, 9.91).y, 9.74 + 0.88 * 0.83)
    for (const dx of [-1.54, 1.54]) near(below(x + dx, 0.2, 9.5).y, 9.74)
  }
})

test('Canopy rises away from the wall with exposed soffit, fascia and wall lamps', () => {
  near(probe([15.45, 6, 0.55], [0, -1, 0]).y, 4.343)
  near(above(15.45, -2.25).y, 4.475)
  near(above(15.45, -3.6).y, 4.57)
  for (let i = 0; i < 5; i++) {
    const x = 8.66 + i * 2.76
    for (const t of [x + 0.31, x + 2.57]) {
      for (const z of [0.53, 1.31, 2.09, 2.87]) {
        const lamp = below(t, z)
        assert.equal(lamp.kind, 9)
        near(lamp.y, 3.73)
      }
    }
    assert.equal(below(x + 1.38, 1.31).kind, 0)
    for (let j = 0; j < 7; j++) assert.equal(front(x + 0.23 + j * 0.39, 3.81).kind, 9)
  }
  for (const x of [6.5, 24.34]) assert.equal(front(x, 3.3).kind, 9)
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
