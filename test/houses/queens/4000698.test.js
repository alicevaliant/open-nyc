import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe, packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3, Triangle } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4000698.js'
import spec from '../../../surveys/4000698.json' with { type: 'json' }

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

test('Long Island City Courthouse: packed triangles retain area and glass', () => {
  assert.ok(triangles.length < 12000 && triangles.length > 1000)
  assert.ok(triangles.every(t => t.getArea() > 0))
  assert.ok(detail.some((v,i) => i%3 === 2 && v>9.125))
})

test('Court Square: low wings, high court, copper roof and archivolt', () => {
  for (const x of [6,53]) near(top(x,7),5.16)
  near(top(21,15),25.77)
  near(top(30,10),31.94)
  near(top(39,45),10.58)
  near(front(29.76,11),0.48)
  near(front(29.76+3.63,7),1.39)
  near(front(29.76,2),3.9)
})

test('Courthouse: paired doors below one three-light transom and a divided fanlight', () => {
  const probe = meshProbe(points,index,detail)
  const hit = (dx,y) => probe([29.76+dx,y,3],[0,0,-1])
  const glazed = (dx,y) => hit(dx,y).kind > 9.125
  // Two leaves divided at the axis; the centre transom light crosses it.
  assert.equal(glazed(0,4.8),false)
  assert.ok(glazed(0,5.86))
  for (const s of [-1,1]) {
    assert.ok(glazed(s*0.31,4.8))
    assert.equal(glazed(s*0.31,5.86),false)
    assert.ok(glazed(s*0.62,5.86))
    assert.ok(hit(s*1.15,4.8).z > hit(s*0.62,4.8).z+0.2)
    // The sloping pediment stands proud of the recessed spandrel.
    assert.ok(hit(s*0.9,7.3).z > hit(s*0.9,7.75).z+0.2)
    assert.ok(hit(s*1.23,8.8).z > hit(s*0.82,8.8).z+0.1)
    assert.ok(glazed(s*1.02,8.8))
  }
})
