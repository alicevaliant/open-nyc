import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3064408.js'
import spec from '../../../surveys/3064408.json' with { type: 'json' }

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

test('Franklin and Java: projected corner bays, side sash, stone badge and fire escape', () => {
  for (const [edge, x] of [[0, 56.62], [1, 2.97]]) {
    const p = probe(edge, x, 9.76)
    near(p.depth, -0.505)
    assert.equal(p.kind, 9.375)
  }
  near(probe(1, 6.07, 9.76).depth, -0.06)
  assert.equal(probe(1, 11.06, 19.22).kind, 9.375)
  near(probe(1, 11.58, 2.21).depth, -0.075)
  near(probe(0, 59.68, 9.54).depth, -0.185)
  near(probe(0, 50.2, 5.19).depth, -0.92)
})

test('Greenpoint: two street peaks, cutouts in the courtyard and lower return roofs', () => {
  near(top(32, 2), 27.01)
  near(top(32, 0.1), 27.1)
  near(probe(1, 11.3, 35, 3, true).h, 25.41)
  near(top(10, 3), 19.89)
  for (const x of [19.6, 30.6, 42.2]) near(top(x, 14), 19.31)
  for (const x of [13, 25, 36, 47]) assert.equal(top(x, 14), undefined)
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
})
