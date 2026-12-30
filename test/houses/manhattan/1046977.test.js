import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1046977.js'
import spec from '../../../surveys/1046977.json' with { type: 'json' }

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
const above = (x, z, y = 90) => probe([x, y, z], [0, -1, 0])
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('1112 Park: seven axes over the plinth and a return on the north', () => {
  for(const x of [2.65,4.13,6.66,8.09,9.57,12.03,13.51]) {
    for(const y of [3.3,7.21,10.6,14.4,27.9,40.51,45.3]) {
      const hit=front(x+0.22,y)
      assert.ok(hit.kind>9,`${x} at ${y}`)
      near(hit.z,-0.25)
    }
  }
  near(front(7.33,13.7).z,0.37)
  near(front(3.32,6.91).z,0.32)
  near(front(12.64,39.1).z,0.24)
  for (const d of [1.86,6.32,14.56,21.28,36.24,39.22]) {
    const mullion=probe([19,30.12,-d],[-1,0,0])
    assert.equal(mullion.kind,0)
    const side=probe([19,30.12,-d-0.2],[-1,0,0])
    assert.ok(side.kind>9)
  }
  assert.ok(position.every(Number.isFinite) && index.length/3<=12000)
})

test('1112 Park: inner decks and high front pavilion stop short of the light court', () => {
  for(const [x,d,h] of [[14,5,47.24],[14,18,49.88],[7,18,50.85],[4,7,58.18],
    [7,7,58.99],[3,3,51.02],[8,33,50.73],[-4,28,52.2],[-11,36,47.24]]) {
    near(above(x,-d).y,h)
  }
  assert.equal(above(2,-20),undefined)
  assert.equal(above(2,-26.8),undefined)
})
