import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001835.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001835))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001835)(m)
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
const top = (x, d) => probe([x, 190, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

// Map front-plane metres back to the original preview via the two diagonals.
function projection(corners, width, height) {
  const [a, b, c, d] = corners.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, u, v) => {
    const q = a.clone().addScaledVector(b, x / width).addScaledVector(d, 1 - y / height)
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('1001835: registered shell is finite, triangulated and within budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Broadway: triple lunette heads, paired sashes and first belt project back to the archive view', () => {
  const src = spec.sources[0]
  const check = projection(src.controlsPx, 17.703, 55.5)
  for (const [i,x] of spec.fit.axes.entries()) {
    const arch = front(x,52.62)
    assert.equal(arch.kind,9.375)
    near(arch.z,0.22)
    check(arch.x,arch.y,...src.archHeadsPx[i])
    const panel = front(x,31.2)
    near(panel.z,0.39)
    check(panel.x,panel.y,...src.panelPx[i])
    for (const dx of [-0.76,0.76]) assert.equal(front(x+dx,31.2).kind,9.375)
    const belt=front([0,8.85,17.7][i],15.85)
    near(belt.z,0.69)
    check(belt.x,belt.y,...src.beltPx[i])
  }
  assert.ok(front(7.23,4).z > 2.44)
  near(front(8.85,9.25).z,2.82)
})

test('East roof break, clock rim and cap fit separate ranges; no second western roof', () => {
  near(top(10,71).y,57.58)
  near(top(10,115).y,54.18)
  near(top(9.04,9.07).y,79.15)
  near(front(11.74,70.98).z,-4.85)
  assert.equal(top(8,25),undefined)
})
