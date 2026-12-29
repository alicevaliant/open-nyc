import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057187.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const layers = decode(gunzipSync(readFileSync(file)))
const feature = [...features(layers.building)].find(f => f.id === spec.feature)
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

test('1057187: exact feature, finite nondegenerate packed mesh within budget', () => {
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

test('305 Riverside: two street walls with recessed windows and projecting belts', () => {
  const pane = hit(32.1,18,-1)
  close(pane.d,0.143)
  assert.equal(pane.kind,9.375)
  close(hit(33,18,-1).d,0)
  close(hit(32.1,10.12,-1).d,-0.38)
  assert.equal(hit(36,21.3,5.79,-1,0,0).kind,9.375)
  assert.ok(hit(36,13.6,5.79,-1,0,0).x > 35)
})

test('103rd Street roof, elevated masses and deep rear light well', () => {
  close(roof(17,2),44)
  close(roof(10,7),51.82)
  close(roof(17,13),47)
  close(roof(30,17),46.75)
  close(roof(17,18),2.47)
  assert.equal(hit(17,100,29,0,-1,0),undefined)
})
