import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/bronx/2053752.js'
import spec from '../../../surveys/2053752.json' with { type: 'json' }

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

test('Allerton Library: only the exact street polygon selects the illustrated mesh', () => {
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

test('Barnes Avenue: slit windows, six-light groups, tilted bottom panes and triple above the entrance', () => {
  near(front(2.16, 3.74).z, 0.05)
  near(front(2.14, 7.67).z, 0.05)
  for (let i = 0; i < 6; i++) {
    const x = 5.3 + (i + 0.5) * 7.41 / 6
    const pane = front(x, 2.69)
    near(pane.z, 0.05)
    assert.equal(pane.kind, 9.375)
    near(front(x, 7.24).z, 0.05)
    near(front(x, 2.1925).z, i === 1 || i === 2 ? 0.245 : 0.05)
  }
  for (let i = 0; i < 3; i++) {
    const x = 16.27 + (i + 0.5) * 3.67 / 3
    near(front(x, 6.55).z, i === 2 ? -0.23 : 0.16 - 0.39 * 0.16 / (1.49 / 3 - 0.04))
  }
  near(front(18.02, 10.53).z, 1.149)
})

test('A rising ramp, short flight and double gate under a low, deep canopy', () => {
  for (const x of [1, 5, 9, 13, 14.8]) near(probe([x, 3, 1.4], [0, -1, 0]).y, 1.1 * (x - 0.2) / 14.76)
  for (let i = 1; i <= 6; i++) {
    near(above(16.3, -2.06 - (i - 0.5) * 0.296).y, 1.1 * (7 - i) / 7)
  }
  for (const x of [15.93, 16.8]) {
    near(front(x, 2.57).z, -0.075)
    near(front(x, 3.75).z, -0.204)
    near(above(x, -1.97).y, 4.47)
  }
  assert.equal(above(16.3, -4), undefined)
})

test('Allerton roof retains the two recesses and the clear gap between raised portions', () => {
  for (const [x, d] of [[2, 5], [8, 11], [9, 20], [16, 10]]) near(above(x, d).y, 9.12)
  near(above(13, 10).y, 12.45)
  near(above(19, 10).y, 12.36)
  near(above(14.63, 20).y, 11.38)
  near(above(6, 0).y, 9.8)
  near(above(20, 0).y, 10.29)
  assert.equal(above(3, 13), undefined)
  assert.equal(above(18, 17), undefined)
})

test('Allerton: recessed door lights, central joint, right crossbar and three canopy grooves', () => {
  for (const x of [15.85, 16.85]) {
    near(front(x, 2.78).z, -0.075)
    near(front(x, 3.09).z, -0.014)
  }
  near(front(16.345, 2.84).z, -0.2)
  near(front(16.85, 2.13).z, -0.041)
  near(front(15.85, 2.13).z, -0.075)
  near(front(16.437, 2.22).z, 0.106)
  for (let i = 0; i < 3; i++) {
    near(front(16.5, 4.12 + 0.101 * i).z, 2.1)
    near(front(16.5, 4.173 + 0.101 * i).z, 2.047)
  }
})
