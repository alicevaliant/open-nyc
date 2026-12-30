import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3033058.js'
import spec from '../../../surveys/3033058.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[a,b],[A,B]] = spec.ring
const length = Math.hypot(A-a,B-b), u = (A-a)/length, v = (B-b)/length
const points = []
for (let i=0; i<position.length; i+=3) {
  const x = position[i] - a*TILE/4096, z = position[i+2] - b*TILE/4096
  points.push(new Vector3(u*x+v*z, position[i+1]+0.68, u*z-v*x))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let best = Infinity, hit
  const p = new Vector3()
  for (let i=0; i<index.length; i+=3) {
    const a = index[i], b = index[i+1], c = index[i+2]
    if (!ray.intersectTriangle(points[a],points[b],points[c],false,p)) continue
    const distance = ray.origin.distanceToSquared(p)
    if (distance < best) {
      hit = { x:p.x, y:p.y, z:p.z, kind:detail[3*a+2] }
      best = distance
    }
  }
  return hit
}
const near = (value, target) => assert.ok(Math.abs(value-target)<0.003, `${value} vs ${target}`)
const front = (x,y) => probe([x,y,12],[0,0,-1])
const above = (x,z) => probe([x,45,z],[0,-1,0])

test('3033058: finite, nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000, `${index.length/3} triangles`)
  for (let i=0; i<index.length; i+=3) {
    const tri = new Triangle(points[index[i]],points[index[i+1]],points[index[i+2]])
    assert.ok(tri.getArea() > 1e-8, `triangle ${i/3}`)
  }
})

const north = (d,y) => probe([-10,y,-d],[1,0,0])
test('Eastern Parkway: oriel of eight lights over the tall entrance and balcony', () => {
  for (const d of [12.7,16.2]) {
    for (const h of [10.62,11.68,12.78,13.81]) {
      near(north(d,h).x,-2.015)
      assert.equal(north(d,h).kind,9.375)
    }
  }
  near(north(15.2,4.27).x,-5)
  near(north(15.2,1.3).x,-0.395)
  near(north(7.1,13.3).x,-1.296)
  near(north(10.3,4.1).x,-1.044)
  near(north(2.24,8.23).x,-0.108)
})

test('Kingston lights and low, main, south and high roof terraces', () => {
  for (const x of [5.2,8.5]) assert.equal(front(x,7.8).kind,9.375)
  near(front(3.46,3.45).z,0.23)
  for (const [x,d,h] of [[4,3,24.54],[7,16,26.22],[23,18,29.34],[17,21,30.13]]) {
    near(above(x,-d).y,h)
    assert.equal(above(x,-d).kind,5)
  }
  assert.equal(above(24,-2),undefined)
  assert.equal(above(-5.2,-17),undefined)
})
