import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2007870.js'
import spec from '../../../surveys/2007870.json' with { type: 'json' }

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
    hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const above = (x, z, y = 16) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('East 173rd Street: two tiers of three four-part openings', () => {
  for (const [l, r] of [[0.415, 4.115], [4.53, 8.16], [8.58, 12.09]]) {
    for (let i = 0; i < 4; i++) {
      const x = l + i * (r - l) / 4
      for (const y of [0.59, 4.55]) {
        near(front(x + 0.018, y).z, -0.079)
        const light = front(x + 0.36, y)
        near(light.z, -0.17)
        assert.ok(light.kind > 9.1)
      }
    }
    assert.ok(front(l + 1, 2.1).z > -0.06)
  }
})

test('Rails enclose a shorter middle light upstairs; mullions step down to recessed glass', () => {
  const x = 4.53 + (8.16 - 4.53) / 2
  for (const y of [0.86, 1.45, 4.4, 5]) near(front(x + 0.4, y).z, -0.093)
  for (const y of [1.36, 4.29, 5.1]) near(front(x + 0.4, y).z, -0.17)
  near(front(x, 4.6).z, -0.079)
  near(front(x + 0.067, 4.6).z, -0.106)
  near(front(x + 0.115, 4.6).z, -0.17)
})

test('Plaque has two raised lobes, a hollow and two ridges below', () => {
  assert.ok(front(15.55, 6.96).z > 0.5)
  assert.ok(front(16.38, 6.53).z > 0.44)
  near(front(16.06, 7.15).z, 0.124)
  const hollow = front(15.72, 6.11).z
  assert.ok(hollow > 0.28 && hollow < 0.33)
  assert.ok(front(15.6, 5.65).z > hollow + 0.22)
  assert.ok(front(16.3, 5.24).z > hollow + 0.2)
})

test('Selwyn return: one glazed bay, a broad blank panel and three more bays', () => {
  const west = (d, h) => probe([-5, h, -d], [1, 0, 0])
  for (const y of [0.55, 4.07]) {
    for (const d of [1.73, 11.53, 15.72, 19.83]) assert.ok(west(d, y).kind > 9.1)
    assert.equal(west(7, y).kind, 0)
    // Interpolate the slightly oblique pier line at the midpoint.
    const line = (west(4.1, y).x + west(9, y).x) / 2
    assert.ok(west(6.55, y).x - line > 0.04)
  }
})

test('Relief, recessed entry and the taller roof with an east projection', () => {
  assert.ok(front(15.8, 5.66).z > 0.32)
  near(front(19, 1.36).z, -1.096)
  near(front(19.12, 3.12).z, 0.081)
  near(front(19.18, 3.12).z, -1.096)
  near(above(6, -3).y, 7.09)
  near(above(6, -10.8).y, 9.86)
  near(above(6, -19.1).y, 9.85)
  near(above(17, -6).y, 8.24)
  near(above(17, -10.95).y, 10.705)
  near(above(25, -6).y, 8.24)
  assert.equal(above(25, -17), undefined)
  assert.ok(index.length / 3 < 7000)
})
