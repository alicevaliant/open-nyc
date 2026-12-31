import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3, Triangle } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4000465.js'
import spec from '../../../surveys/4000465.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[a,b],[c,d]] = spec.ring
const span = Math.hypot(c-a,d-b)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i]-a*TILE/4096, z = position[i+2]-b*TILE/4096
  points.push(new Vector3((x*(c-a)+z*(d-b))/span, position[i+1]+0.68, (x*(b-d)+z*(c-a))/span))
}
const triangles = []
for (let i = 0; i < index.length; i+=3) {
  triangles.push(new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]]))
}
function sample(x, h, z, roof = false) {
  const ray = new Ray(new Vector3(x,h,z), roof ? new Vector3(0,-1,0) : new Vector3(0,0,-1))
  let value = -Infinity
  const p = new Vector3()
  for (const t of triangles) {
    if (ray.intersectTriangle(t.a,t.b,t.c,false,p)) value = Math.max(value, roof ? p.y : p.z)
  }
  return value
}
const top = (x, d) => sample(x,50,-d,true)
const front = (x,y) => sample(x,y,12)
const near = (v,t) => assert.ok(Math.abs(v-t)<0.016, `${v} vs ${t}`)

test('Long Island City Post Office: packed triangles retain area and glass', () => {
  assert.ok(triangles.length < 12000 && triangles.length > 1000)
  assert.ok(triangles.every(t => t.getArea() > 0))
  assert.ok(detail.some((v,i) => i%3 === 2 && v>9.125))
})

test('21st Street: roof crown, portico, rail openings and fifteen upper lights', () => {
  near(top(5,15),11.87)
  near(top(19,20),13.5)
  near(top(26,30),14.5)
  const mid = span*TILE/8192
  near(front(mid,13.4),2.54)
  near(front(mid+1.775,6),2.016)
  assert.ok(front(1.4,12.67) < -0.5)
  for (let n=-7;n<=7;n++) near(front(mid+n*mid/7.5,8),0.067)
})

test('21st Street: recessed lights and separate transoms above the stair landing', () => {
  const mid = span*TILE/8192, bay = mid/7.5
  const probe = meshProbe(points, index, detail)
  for (const side of [-1, 1]) {
    const x = mid + side*6*bay
    for (const y of [4, 8]) {
      const pane = probe([x, y, 12], [0, 0, -1])
      assert.ok(pane.kind > 9.125 && front(x + 1.2, y) - pane.z > 0.16)
      // A grazing ray inside the opening must meet a jamb, not escape to the next bay.
      near(probe([x, y, 0.16], [side, 0, 0]).x, x + side*0.9)
    }
    for (const y of [2.94, 3.48, 4.5]) assert.ok(probe([x, y, 12], [0, 0, -1]).kind < 1)
  }
  for (const x of [mid - bay, mid, mid + bay]) {
    assert.ok(probe([x + 0.4, 2, 12], [0, 0, -1]).kind < 1)
    assert.ok(probe([x, 4.5, 12], [0, 0, -1]).kind > 9.125)
    assert.ok(front(x, 3.6) - front(x, 4.5) > 0.18)
  }
})

test('Portico rails descend from the plinths; first parapet bay has seven shouldered balusters', () => {
  const mid = span*TILE/8192
  assert.ok(front(mid, 14.15) > front(mid, 13.4) + 0.15)
  for (const n of [-1.5, -0.5, 0.5, 1.5]) {
    const x = mid + n*3.55
    assert.ok(front(x + 0.63, 9.78) > 2.3)
    assert.ok(front(x, 1.5) > 3 && front(x, 1.5) > front(x, 1.9))
    assert.ok(front(x + 0.1, 1.5) < 2.2)
  }
  for (let i = 0; i < 7; i++) {
    const x = 0.8 + 0.34*i
    assert.ok(front(x, 12.31) > front(x, 12.67) + 0.06)
    if (i < 6) assert.ok(front(x + 0.17, 12.67) < -0.5)
  }
})
