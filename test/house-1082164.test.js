import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082164.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1082164))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1082164)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1082164: no collapsed, nonfinite or over-budget geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Pulitzer Hall: double central door, landing, four round supports and five east arches', () => {
  for (const x of [30.2,31.3]) near(front(x,2.21).z,2.07)
  near(top(29,-3.6).y,0.55)
  near(top(29,-4.57).y,0.139)
  for (const x of spec.fit.columns) assert.ok(front(x,11.2).z > 2.31)
  for (const x of spec.fit.axes.slice(7)) {
    assert.equal(front(x+0.42,10.4).kind,9.375)
    near(front(x+0.42,10.4).z,-0.21)
    near(front(x,13.47).z,0.12)
    near(front(x,15.5).z,-0.19)
    near(front(x,22.78).z,0.35)
    near(front(x,24).z,-0.19)
  }
  assert.ok(points.every(p => p.z < 4.77 && (p.x > 18.64 || p.z < 0.001)))
})

test('Pulitzer Hall: hip, ridge, dormer caps, portico and high rear patch', () => {
  near(top(31,-2.8).y,19.65)
  near(top(39.9,13.2).y,33.77)
  for (const x of spec.fit.axes.slice(0,-1)) near(top(x,2).y,30.01)
  near(top(15.8,13).y,29.97)
  assert.ok(Math.abs(top(27,8.1).y-30.835)<0.04)
  assert.ok(Math.abs(top(42.8,3).y-28.4)<0.04)
})

test('Pulitzer Hall: front plane and projected colonnade match the oblique campus image', () => {
  const { camera, columns, axes } = spec.fit
  const [X,Z,H,phi,tilt,roll,f,cx,cy] = camera
  const samples = columns.map(x => [x,-1.79,17.18])
  for (const y of [13.32,6.78,17.23]) for (const x of axes.slice(7)) samples.push([x,0,y])
  for (const [i,[x,d,y]] of samples.entries()) {
    const depth = (X-x)*Math.sin(phi)+(d+Z)*Math.cos(phi)
    const u = (x-X)*Math.cos(phi)+(d+Z)*Math.sin(phi)
    const v = (y-H)*Math.cos(tilt)-depth*Math.sin(tilt)
    const s = f/((y-H)*Math.sin(tilt)+depth*Math.cos(tilt))
    const [a,b] = spec.sources[0].marksPx[i]
    const dx = cx + s*(u*Math.cos(roll)+v*Math.sin(roll))-a
    const dy = cy - s*(v*Math.cos(roll)-u*Math.sin(roll))-b
    assert.ok(Math.hypot(dx,dy)<6, `mark ${i}: ${dx}, ${dy}`)
  }
})
