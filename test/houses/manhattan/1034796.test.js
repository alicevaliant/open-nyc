import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Vector3, Ray } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1034796.json' with { type: 'json' }

const tile = loadHouseTile('4825-6157')
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const select = studiesFor('4825,6157')
const rings = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))
const mesh = new Batch()
select(feature, rings, spec.bin)(mesh)
const { index, position, detail } = mesh.pack()
const [[x0,z0]] = spec.ring
const pts = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - TILE*x0/4096, z = position[i+2] - TILE*z0/4096
  pts.push(new Vector3((15*x+8*z)/17, position[i+1]+.68, (15*z-8*x)/17))
}

test('13 West 54th: one ring and finite, non-degenerate packed triangles', t => {
  assert.equal(rings.length, 1)
  assert.equal(select(feature, rings, 0), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  t.diagnostic(`${index.length / 3} triangles`)
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(pts, index, 0)
})

function distance(x,y,z,dy,dz) {
  const ray = new Ray(new Vector3(x,y,z), new Vector3(0,dy,dz))
  let nearest = Infinity
  const point = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(pts[index[i]], pts[index[i+1]], pts[index[i+2]], false, point))
      nearest = Math.min(nearest, ray.origin.distanceTo(point))
  }
  return nearest
}

const near = (a,b) => assert.ok(Math.abs(a-b) < .002, `${a} vs ${b}`)
test('curved bay projects below paired tiers of three recessed sash', () => {
  const front = (x,h) => 3 - distance(x,h,3,0,-1)
  for (const x of [1.8,3.75,5.6]) for (const h of [10.5,14]) near(front(x,h),-.14)
  assert.ok(front(5.01,7) > front(3.5,7) + .24)
  near(front(5.01,9.7),1.2511)
  near(front(1,6.25),.94)
})
test('ridge steps down onto main roof before the rear rise', () => {
  const roof = d => 35 - distance(2,35,-d,-1,0)
  near(roof(1.48),20.44)
  near(roof(6),19.81)
  near(roof(12),23.85)
})

test('nine turned balusters stand clear on a bowed balcony over the arch', () => {
  const front = (x,y) => 3 - distance(x,y,3,0,-1)
  for (let i = 0; i < 9; i++) {
    const x = .41 + .235*i
    assert.ok(front(x,5.8) > front(x,6) + .04)
    assert.ok(front(x+.08,5.8) > .55)
    near(front(x+.08,6),0)
    if (i < 8) near(front(x+.1175,5.8),0)
  }
  for (const y of [5.46,6.28]) {
    assert.ok(front(1.35,y) > front(.25,y) + .15)
    near(front(.25,y),front(2.45,y))
  }
  assert.ok(front(1.31,5.18) > .7)
})

test('four projecting blocks alternate with exposed stone on each of the bow piers', () => {
  const front = (x,y) => 3 - distance(x,y,3,0,-1)
  for (const x of [2.88,4.23,5.79,7.13]) {
    for (let i = 0; i < 4; i++) {
      const y = 6.68 + i*.55
      const relief = front(x,y) - front(x,y+.26)
      assert.ok(relief > .10 && relief < .15)
    }
  }
})

test('paired jamb blocks below, shallow projecting brows above', () => {
  const front = (x,y) => 3 - distance(x,y,3,0,-1)
  for (const x of [1.2,3.24,5.02]) {
    near(front(x,10.97),.14)
    near(front(x,11.3),0)
    near(front(x,11.64),.14)
  }
  for (const x of [1.795,3.695,5.585]) {
    near(front(x+.38,15.25),.08)
    near(front(x+.38,15.35),.19)
    near(front(x+.38,15.5),0)
  }
})
