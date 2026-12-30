import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1033904.js'
import spec from '../../../surveys/1033904.json' with { type: 'json' }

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
const top = (x, d) => probe(0, x, 45, d, true)?.h
function near(value, expected, tolerance = 0.004) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('West 85th: alternating bay widths, tripartite center and keyed hoods', () => {
  for (const y of [8.42, 12.06, 15.17, 18.26, 21.38, 24.67]) {
    for (const x of [2.51, 5.85, 9.49, 13.41, 17.05, 20.39]) {
      near(probe(0, x + 0.23, y).depth, 0.224)
    }
  }
  near(probe(0, 9.49, 12.06).depth, 0.224)
  near(probe(0, 9.49 + 0.49, 12.06).depth, 0.095)
  near(probe(0, 9.49, 21.38).depth, 0.095)
  near(probe(0, 5.85 + 0.72, 12.06).depth, 0)
  assert.ok(probe(0, 5.85, 13.85).depth < -0.25)
})

test('West 85th: recessed right-hand portal, stone panels, balcony and piers', () => {
  near(probe(0, 9.63, 2.02).depth, 0.224)
  near(probe(0, 13.42, 2.02).depth, 0.544)
  near(probe(0, 13.42, 5.3).depth, 0.224)
  assert.ok(probe(0, 13.17, 4.16).depth < -0.135)
  near(probe(0, 13.1, 7.93).depth, -0.764)
  for (const x of [7.63, 11.13, 14.917]) near(probe(0, x, 4.73).depth, -0.229)
})

test('West 85th: both open courts, three roof levels, capped high cluster and stepped rear volume', () => {
  near(top(5, 3), 27.755)
  for (const x of [2, 20]) assert.equal(top(x, 14), undefined)
  near(top(7.31, 14), 27.505)
  near(top(10, 16), 29.91)
  near(top(14.45, 14.43), 34.993)
  near(top(7.6, 23), 30.725)
  near(top(18, 22.5), 30.455)
  near(top(11, 25.9), 27.85)
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
})
