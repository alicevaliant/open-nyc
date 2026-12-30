import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3056953.js'
import spec from '../../../surveys/3056953.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const vertices = []
for (let i = 0; i < position.length; i += 3)
  vertices.push(new Vector3(position[i], position[i + 1] + 0.68, position[i + 2]))

function probe(edge, x, h, depth = -4, down = false) {
  const [a, b] = spec.ring.slice(edge, edge + 2)
  const u = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize()
  const v = new Vector3(u.z, 0, -u.x)
  const start = new Vector3(a[0] * TILE / 4096, h, a[1] * TILE / 4096)
  start.addScaledVector(u, x).addScaledVector(v, depth)
  const ray = new Ray(start, down ? new Vector3(0, -1, 0) : v)
  const p = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(start)
    if (d >= nearest) continue
    nearest = d
    hit = { h: p.y, depth: depth + d, kind: detail[a * 3 + 2] }
  }
  return hit
}
const top = (x, d) => probe(0, x, 35, d, true)?.h
function near(value, expected, tolerance = 0.004) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('Putnam: four arch centers, door behind stair and two tiers of projecting sash', () => {
  for (const x of [1.62, 4.83, 11.83]) {
    const hit = probe(0, x, 4.36)
    assert.equal(hit.kind, 9.375)
    near(hit.depth, x < 6 ? -0.043 : 1.567)
  }
  near(probe(0, 8.87, 3.5).depth, 1.562)
  for (const h of [7.84, 11.72]) near(probe(0, 2.79, h).depth, -0.674)
  for (let i = 0; i < 9; i++) near(top(9.1, 0.35 - i * 0.273), 1.57 - (i + 1) * 0.157)
  near(top(9.1, 1.14), 1.57)
})

test('Putnam: conical cap, chimney, two ridges, shallow roof fall and lower rear ell', () => {
  near(top(7.0, 0.65), 23.16, 0.05)
  near(top(0.35, 0.43), 19.45)
  near(top(3.36, 2.25), 19.23, 0.05)
  near(top(11.26, 3.10), 17.94)
  for (const x of [1, 5, 9, 11]) {
    near(top(x, 6), 16.63, 0.11)
    near(top(x, 14), 16.35, 0.09)
  }
  near(top(5, 22), 9.65)
  near(top(8, 34), 9.65)
  assert.equal(top(1, 34), undefined)
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
})
