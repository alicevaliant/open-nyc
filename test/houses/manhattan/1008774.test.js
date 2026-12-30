import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1008774.js'
import spec from '../../../surveys/1008774.json' with { type: 'json' }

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

test('425 Lafayette: three arched groups and a higher centre with five paired lights', () => {
  const w = span*TILE/4096/3
  for (let i=0; i<3; i++) {
    const mid=(i+0.5)*w
    for (const offset of [-7.05,-2.42,0,2.42,7.05]) {
      const x=mid+offset+0.29
      for(const h of [2.31,9.71,15.17]) {
        const hit=front(x,h)
        assert.ok(hit.kind>9)
        near(hit.z,i===1?-0.15:-0.37)
      }
      assert.equal(front(x,20.93)?.kind>9,i===1)
      assert.equal(front(x,1.21).kind>9,i===1 && Math.abs(offset)<4)
    }
    near(front(mid+4.5,6.7).z,i===1?0.62:0.4)
  }
  assert.ok(position.every(Number.isFinite) && index.length/3<=12000)
})

test('425 Lafayette: high roof strips and low rear wings remain separate', () => {
  for(const [x,d,y] of [[10,10,24.83],[30,14,24.56],[49,20,24.9],[19,26,27.26],
    [38,32,26.22],[12,33,6.9],[50,34,8.32],[63,40,6.72],[61,16,16.65]]) {
    near(above(x,-d).y,y)
  }
  assert.equal(above(29,-35),undefined)
})
