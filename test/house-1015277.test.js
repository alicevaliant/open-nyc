import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015277.json' with { type: 'json' }

const path = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(path)))
const match = studiesFor('4824,6157')
const parts = []
for (const f of features(tile.building)) {
  if (![2833537640, 2586461490, 18605670].includes(f.id)) continue
  for (const ring of f.loadGeometry()) {
    const draw = match(f, [ring], 1015277)
    if (!draw) continue
    assert.equal(f.id, 2833537640)
    assert.equal(match(f, [ring], 0), undefined)
    parts.push(draw)
  }
}
assert.equal(parts.length, 1)
const batch = new Batch()
parts[0](batch)
const { index, position } = batch.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function first(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let near = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < near) { near = d; hit = p.clone() }
  }
  return hit
}
const close = (a, b) => assert.ok(Math.abs(a-b) < 0.002, `${a} vs ${b}`)

test('1015277 single tower: central and northeast raised patches, lower rear deck', () => {
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9)
  }
  const height = (x,d) => first([x,100,-d],[0,-1,0]).y
  close(height(1.3,8), 87.9)
  close(height(4,23), 87.9)
  close(height(4,41), 85.1)
  assert.equal(first([4,100,-53],[0,-1,0]), undefined)
})

test('1015277 silver fins project past thin divisions and align with the photographed crossings', () => {
  const face = (x,y) => first([x,y,1],[0,0,-1])
  close(face(1.92,7).z, 0.075)
  close(face(1.25,7).z, 0.035)
  close(face(4,7).z, 0)
  const [a,b,c,d,e,f,g,h,k] = spec.fit.projection
  for (const [x,y,u,v] of [[3.02,4.15,175,500],[3.02,8.8,173,412],[5.29,16.28,205,316]]) {
    const p = face(x,y)
    close(p.z, 0.19)
    const w = g*p.x + h*p.y + 1
    const dx = (a*p.x + b*p.y + c)/w - 165, dy = (d*p.x + e*p.y + f)/w - 314
    const scale = 1 + k*(dx*dx + dy*dy)/100000
    assert.ok(Math.hypot(165 + dx*scale - u, 314 + dy*scale - v) < 6)
  }
})
