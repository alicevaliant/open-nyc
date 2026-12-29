import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1081239.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1081239))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1081239)(m)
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
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('1081239 stays under the illustrated mesh budget without degenerate triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('East 68th: sloping nave planes, rear polygon and belfry', () => {
  near(top(2, 10).y, 15.745)
  near(top(8, 40).y, 15.732)
  near(top(4, 57).y, 15.38)
  near(top(14, 47).y, 6.74)
  assert.equal(top(15, 25), undefined)
  assert.ok(top(14.56, 8.1).y > 23.8)
})

test('Saint Catherine: paired wood leaves, triplet of leaded lancets, recessed belfry', () => {
  for (const u of [3.6, 7.43]) {
    near(front(u+0.242, 2.381).z, -0.226)
    near(front(u-0.242, 2.381).z, -0.226)
    near(front(u, 4.622).z, -0.33)
  }
  for (const x of [3.54,5.48,7.43]) {
    const p = front(x+0.09, 10.19)
    near(p.z, -0.216)
    assert.ok(p.kind > 9.125)
  }
  near(front(5.46, 18.21).z, 0.186)
  near(front(13.82, 19).z, -6.056)
  near(front(15.41, 19).z, -6.056)
  near(top(4, -1.1).y, 0.8)
})

test('East 68th: portal and lancet crowns project onto their recorded arcs', () => {
  const { controls, apices } = spec.sources[0]
  const [a,b,c,d] = controls.map(([, ,u,v]) => new Vector3(u,v,1))
  const scale = c.applyMatrix3(new Matrix3().set(b.x,d.x,a.x, b.y,d.y,a.y, 1,1,1).invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  for (const [i, [x, , ,y]] of spec.fit.openings.entries()) {
    const p = points.find(p => Math.abs(p.z) < 0.001 && Math.hypot(p.x-x,p.y-y) < 0.001)
    assert.ok(p)
    const q = a.clone().addScaledVector(b,p.x/10.95).addScaledVector(d,(15-p.y)/13.88)
    const [u,v] = apices[i]
    assert.ok(Math.hypot(q.x/q.z-u, q.y/q.z-v) < 3)
  }
})
