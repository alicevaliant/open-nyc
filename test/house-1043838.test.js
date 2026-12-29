import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1043838.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1043838))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1043838)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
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
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('1043838: packed geometry is finite and nondegenerate', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(t.getArea() > 1e-9)
  }
})

test('East 62nd: triplets flank a stepped doorway below the rose', () => {
  for (const x of [1.96,13.38]) {
    for (const a of [x-0.66,x,x+0.66]) {
      near(front(a,6).z,0.04)
      near(front(a,3.3).z,0.13)
    }
    near(front(x+0.25,1).z,0.11)
  }
  near(front(7.64,9.46).z,0.27)
  near(front(7.22,2.5).z,0.47)
  near(front(7.64,6.17).z,1.74)
  for (let i=0;i<6;i++) near(top(8.31,-2.31-i*0.3).y,1.08-i*0.18)
  assert.equal(top(8,-4.1),undefined)
})

test('East 62nd: short high gable and low rear corners on the notched plan', () => {
  near(top(7.64,1.6).y,14.59)
  near(top(8.64,2).y,13.31)
  near(top(7,12).y,8.96)
  for (const [x,d] of [[4.63,15.18],[9.82,15.35],[3.19,15.08]]) assert.ok(top(x,d).y >= 8.79)
  assert.equal(top(0.7,17),undefined)
  near(top(2,26).y,4.8)
  near(top(7,26).y,9.5+0.24*(26-24.9)/(28.71-24.9))
})
