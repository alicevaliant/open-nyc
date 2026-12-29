import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3026581.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3026581))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3026581)(m)
const { position, index, detail } = m.pack()
const a = spec.ring[0], b = spec.ring[13]
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 260, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3026581 dispatches a bounded mesh on the nominated ground part', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Armory: the nested east buffer has no second illustrated gatehouse', () => {
  const data = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6163.gz', import.meta.url))))
  const east = [...features(data.building)].find(f => f.id === 2418119690)
  const matchEast = studiesFor('4825,6163')
  const clip = east.loadGeometry().filter(r => matchEast(east,[r],spec.bin))
  assert.equal(clip.length,1)
  const part = new Batch()
  matchEast(east,clip,spec.bin)(part)
  assert.equal(part.indices.length,0)
  assert.equal(matchEast(east,clip,0),undefined)
})

test('Armory: paired lower bays, arcade crowns and round-headed passage', () => {
  near(front(31.6,4.1).z,2.29)
  near(front(31.8,4.1).z,2.21)
  for(const axis of spec.fit.wingAxes) {
    const x=41.34+axis
    for(const dx of [-.53,.53]) near(front(x+dx,2.91).kind,9.375)
    near(front(x,7.18).kind,9.375)
    near(front(x,8.36).kind,9.375)
    assert.equal(front(x,8.62).kind,0)
  }
  // Homography from the top of base and parapet controls in the reading.
  const y=8.55
  for(const [j,[u,v]] of spec.sources[0].upperCrownsPx.entries()) {
    const x=spec.fit.wingAxes[j+2]
    const q=1-.01076273*x+.00146948*y
    assert.ok(Math.hypot((10.589*x+.3427*y+432.42)/q-u,(-5.25974*x-23.56846*y+495.15)/q-v)<4)
  }
})

test('Armory: unequal towers, low wing roofs and barrel with short ridge monitor', () => {
  near(top(23,1).y,28.55)
  near(top(38,2).y,18.95)
  near(top(16,24).y,11.2)
  near(top(10,130).y,15.7)
  near(top(32,127).y,23.3)
  near(top(32,88).y,26.1)
  near(top(32,153).y,7.38)
})
