import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3029665.js'
import spec from '../../../surveys/3029665.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = -56, uz = 86, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 6626 * TILE / 4096, z = position[i + 2] - 10141 * TILE / 4096
  points.push(new Vector3((ux * x + uz * z) / span - span * TILE / 8192, position[i + 1] + 0.68, (uz * x - ux * z) / span - 7.91))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: hit.x, h: hit.y, d: hit.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -12], [0, 0, 1])
const top = (x, d) => probe([x, 38, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Central Library: curved crest, low hall, lateral wings and rounded end are distinct levels', () => {
  close(top(0,-0.25).h,24.89)
  close(top(0,20).h,16.43)
  close(top(0,52).h,10.67)
  close(top(-48,49).h,18.28)
  close(top(45,52).h,18.28)
  close(top(58,79).h,14.79)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('Plaza: two piers, fifteen inset panel centres and clerestory behind the lintel', () => {
  for (const x of [-4.2,4.2]) assert.ok(front(x,10).d < -0.58)
  for (const x of [-2.16,0,2.16]) {
    for (let j=0;j<5;j++) {
      const q=front(x,4+j*1.6)
      assert.ok(q.d>=1.24 && q.d<=1.32)
    }
    assert.equal(front(x,13.2).kind,9.375)
    close(front(x,13.2).d,1.52)
    close(front(x,16.3).d,-0.579)
  }
  for (const x of [-18.25,18.23]) assert.equal(front(x,8).kind,9.375)
})

test('Upper flight rises to the landing without spilling beyond the terrace', () => {
  close(top(0,-3).h,1.01)
  for (let i=0;i<7;i++) close(top(0,-6.7-i*0.41).h,1.01*(7-i)/7)
  assert.equal(top(0,-9.8),undefined)
})
