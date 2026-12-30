import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1087170.js'
import spec from '../../../surveys/1087170.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096
  const z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceToSquared(p)
    if (d >= best) continue
    best = d
    hit = { y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 20) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

const corner = span * TILE / 4096

test('171 West: panelized headwall only above the retained base, including two dark interruptions', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  for (const x of [1.2, 9.6, 14.8, 18.11, 22]) {
    near(front(corner - x, 9.45).z, 0.17)
    near(front(corner - x, 8.87).z, 0.04)
    near(front(corner - x, 15.57).z, 0.24)
  }
  for (const x of [4, 7.8, 11.9]) near(front(corner - x, 8.87).z, 0.065)
  const generated = front(corner - 10, 2.5)
  near(generated.z, 0)
  near(generated.kind, 1.138031)
  near(above(corner - 14, 3.5).y, 5.5)
  assert.equal(above(corner - 14, 4.2), undefined)
})

test('171 West: low roof extends under the separate tower, no replacement tower or wing', () => {
  const across = (x, depth) => above(corner + 0.3386 * x - 0.941 * depth, -0.941 * x - 0.3386 * depth, 135)
  near(across(3, 7).y, 15.61)
  near(across(5, 38).y, 15.61)
  near(across(12, 4).y, 18.97)
  for (const x of [17, 23, 29, 39, 46, 52]) near(across(x, 5).y, 20.81)
  near(across(34, 6).y, 18.97)
  near(across(34, 15).y, 15.61)
  assert.equal(across(92, -13), undefined)
})
