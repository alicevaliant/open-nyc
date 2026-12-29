import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3, Triangle, Ray } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1034796.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(url)))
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
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(pts[index[i]], pts[index[i+1]], pts[index[i+2]]).getArea() > 0)
  }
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
