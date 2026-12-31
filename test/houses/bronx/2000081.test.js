import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2000081.js'
import spec from '../../../surveys/2000081.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[a,b],[A,B]] = spec.ring
const length = Math.hypot(A-a,B-b), u = (A-a)/length, v = (B-b)/length
const points = []
for (let i=0; i<position.length; i+=3) {
  const x = position[i] - a*TILE/4096, z = position[i+2] - b*TILE/4096
  points.push(new Vector3(u*x+v*z, position[i+1]+2, u*z-v*x))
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

test('2000081: finite, nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000, `${index.length/3} triangles`)
  for (let i=0; i<index.length; i+=3) {
    const tri = new Triangle(points[index[i]],points[index[i+1]],points[index[i+2]])
    assert.ok(tri.getArea() > 1e-8, `triangle ${i/3}`)
  }
})

test('Saint Ann’s: central three-light lancet and pointed doorways behind the brickwork', () => {
  for (const x of [4.95,5.8,6.65]) {
    const p=front(x,4.46)
    near(p.z,-0.205)
    assert.equal(p.kind,9.375)
  }
  near(front(5.8,6.88).z,-0.205)
  assert.ok(front(6.52,6.88).z>=0)
  for (const x of [2.02,9.53]) {
    near(front(x,4.52).z,-0.39)
    assert.ok(front(x+0.69,4.51).z>=0)
    near(front(x+0.35,2.24).z,-0.307)
  }
  near(front(5.8,1.59).z,0.091)
  for (let i=0; i<7; i++) near(above(6,1.4+i*0.295).y,1.04*(7-i)/7)
  assert.equal(above(6,3.52),undefined)
})

test('Saint Ann’s: raised pointed leaf moulding within the painted casing', () => {
  // Centre of the panel and the stile beyond its vertical bead.
  const x = 1.67
  near(front(x,2.24).z,-0.307)
  assert.ok(front(x+0.16,2.24).z>-0.29)
  // At the head the moulding has turned inward to meet over the panel.
  near(front(x+0.16,2.59).z,-0.307)
  assert.ok(front(x,2.59).z>-0.29)
  near(front(x,2.66).z,-0.307)
  for (const centre of [2.02,9.53]) {
    near(front(centre,4.58).z,-0.07)
    near(front(centre-0.735,2.44).z,-0.075)
  }
})

test('Saint Ann’s: four broad rails behind the thinner crossbars at the photographed rows', () => {
  // Reproject each packed front hit using the square-on fit, not the city camera.
  const pitch = 17.47*Math.PI/180, c = Math.cos(pitch), s = Math.sin(pitch)
  function check(y, depth, row) {
    const p = front(5.8,y)
    near(p.z,depth)
    const h = p.y-1.1, d = 20-p.z
    const pixel = 444.5-741*(h*c-d*s)/(h*s+d*c)
    assert.ok(Math.abs(pixel-row)<1, `${pixel} vs row ${row}`)
  }
  for (const [y,row] of [[5.95,495],[4.97,530],[3.98,566],[3,603]]) check(y,-0.121,row)
  for (const [y,row] of [[5.5,511],[4.75,538],[4.15,560],[3.37,589],[2.63,617]]) check(y,-0.071,row)
  near(front(5.8,6.5).z,-0.205)
  near(front(5.18,1.56).z,0.06)
})

test('Two roof slopes on the nave, transverse ridge, and the centered bell tower', () => {
  for (const [x,d,y] of [[2,8,8.1916],[10,8,8.1565],[42,25,9.2663],[42,29,9.3578]]) {
    const p=above(x,-d)
    near(p.y,y)
    assert.equal(p.kind,5)
  }
  near(above(5.85,-1.88).y,22.25)
  near(above(6.27,-1.88).y,21.82)
  near(above(7.46,-1.88).y,13.01)
  near(front(5.8,11.14).z,-0.5)
  assert.ok(front(5.85,18).z<-1)
})
