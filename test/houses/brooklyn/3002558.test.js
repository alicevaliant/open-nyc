import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature } from '../../../support/house-mesh.js'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3002558.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const lookup = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => lookup(feature, [r], spec.bin))
assert.equal(rings.length, 1)
const batch = new Batch()
lookup(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const [a,b] = spec.ring
const angle = Math.atan2(b[1]-a[1], b[0]-a[0]), u = Math.cos(angle), v = Math.sin(angle)
const points = []
for (let i=0; i<position.length; i+=3) {
  const x = position[i] - a[0]*TILE/4096, z = position[i+2] - a[1]*TILE/4096
  points.push(new Vector3(x*u+z*v, position[i+1]+0.68, x*v-z*u))
}

test('3002558: exact feature, finite nondegenerate packed mesh within budget', () => {
  assert.equal(lookup(feature, rings, 0), undefined)
  assert.equal(lookup(feature, [[...rings[0]].reverse()], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 12000*3)
  for (let i=0; i<index.length; i+=3) {
    const area = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]]).getArea()
    assert.ok(Number.isFinite(area) && area > 1e-9)
  }
})

function hit(x,y,d, dx=0,dy=0,dd=1) {
  const ray = new Ray(new Vector3(x,y,d), new Vector3(dx,dy,dd))
  const p = new Vector3()
  let near = Infinity, result
  for (let i=0; i<index.length; i+=3) {
    const a = index[i]
    if (!ray.intersectTriangle(points[a], points[index[i+1]], points[index[i+2]], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance < near) {
      near = distance
      result = { x: p.x, y: p.y, d: p.z, kind: detail[a*3+2] }
    }
  }
  return result
}
function close(a, b) {
  assert.ok(Math.abs(a-b)<0.006, `${a} vs ${b}`)
}
const roof = (x,d) => hit(x,100,d,0,-1,0).y

test('210 Joralemon: ten tapering shafts stand in front of a recessed entrance', () => {
  for (let i=0; i<10; i++) {
    const x = 22.62 + i*4.15
    const lower = hit(x,2,-1).d, upper = hit(x,9.8,-1).d
    assert.ok(lower>0.43 && lower<0.49)
    assert.ok(upper-lower>0.16)
    if (i<9) assert.ok(hit(x+2.075,6,-1).d>3)
  }
  close(hit(36.16,7,-1).d,3.485)
  close(hit(9.48,3.21,-1).d,-0.066)
  assert.equal(hit(29.47,32.78,-1).kind,9.375)
  close(hit(29.47,32.78,-1).d,19.534)
})

test('the colonnade is low between two pitched roofs and a taller hipped center', () => {
  close(roof(32,5),12.57)
  close(roof(9.45,13.1),51.75)
  close(roof(73,13),51.75)
  assert.ok(roof(12,12)<51)
  close(roof(41,34),76.41)
  assert.ok(roof(33,30)>65 && roof(33,30)<68)
  assert.equal(hit(23,100,46,0,-1,0),undefined)
})

test('Joralemon base: twelve courses frame stacked triples and a solid spandrel', () => {
  for (let i=0;i<12;i++) close(hit(17,1.98+i*0.76,-1).d,-0.26)
  for (let i=1;i<12;i++) close(hit(17,1.6+i*0.76,-1).d,-0.19)
  for (const y of [3.32,4.7,8.82,9.94]) close(hit(14.49,y,-1).d,-0.09)
  close(hit(14.49,6.8,-1).d,-0.18)
  for (const y of [2.6,8.3]) {
    for (const offset of [-0.9,0,0.9]) assert.equal(hit(14.49+offset,y,-1).kind,9.375)
    for (const offset of [-0.45,0.45]) close(hit(14.49+offset,y,-1).d,-0.11)
    // Beyond the second shaft the back wall has a narrower triple, not a pair.
    for (const offset of [-0.27,0.27]) close(hit(26.77+offset,y,2.5).d,3.47)
    assert.equal(hit(26.77,y,2.5).kind,9.375)
  }
})
