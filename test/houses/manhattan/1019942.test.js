import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1019942.js'
import spec from '../../../surveys/1019942.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - 4580 * TILE / 4096
  const dz = position[i + 2] + 7103 * TILE / 4096
  points.push(new Vector3((-2 * dx - dz) / Math.sqrt(5), position[i + 1] + 0.68, (dx - 2 * dz) / Math.sqrt(5)))
}

function first(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const p = ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, new Vector3())
    if (p && p.distanceTo(ray.origin) < nearest) {
      nearest = p.distanceTo(ray.origin)
      hit = { p, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const top = (x, depth) => first([x, 25, -depth], [0, -1, 0])
const front = (x, y) => first([x, y, 5], [0, 0, -1])
const near = (v, t) => assert.ok(Math.abs(v - t) < 0.002, `${v} vs ${t}`)

test('210 East 30th: pitched roof ends at the shorter mapped rear, not the depth of No. 208', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.equal(top(3, 8).kind, 5)
  near(top(3, 0.3).p.y, 12.98)
  near(top(3, 8.05).p.y, 12.17)
  near(top(3, 15.3).p.y, 11.73)
  assert.equal(top(3, 15.5), undefined)
})

test('210 East 30th: raised recessed door below two right sashes; unknown parlor left plain', () => {
  near(top(5, -0.7).p.y, 2.13)
  near(top(5, -3.7).p.y, 2.13 / 11)
  near(front(5.22, 2.5).p.z, -0.359)
  for (const [x, y] of [[5.1, 6.3], [5.03, 10], [3.06, 9.1]]) assert.equal(front(x, y).kind, 9.375)
  near(front(2, 3.3).p.z, 0.009)
  near(front(2, 3.4).p.z, 0)
})
