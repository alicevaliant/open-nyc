import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1062894.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1062894))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1062894)(m)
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
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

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

test('West 165th: only the church ring, with a finite street mesh', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('St Rose: project the roundel rim, paired arches, aisle heads and three arcade controls', () => {
  const p = spec.sources[0], { roseHeight, slit, pairs } = spec.fit
  const project = projection(p.controlsPx, 21.894, 11.25)
  const x = 10.947
  for (const [i, side] of [-1, 1].entries()) {
    project(x + side * 2.73, roseHeight, ...p.rosePx[i])
    project(x, roseHeight - side * 2.73, ...p.rosePx[i + 2])
    project(x + side * slit, 8.547, ...p.slitsPx[i])
    project(x + side * pairs, 9.817, ...p.pairsPx[i])
    project(x + side * 4.09, 16.772, ...p.arcadePx[i + 1])
  }
  project(x, 19.432, ...p.arcadePx[0])
})

test('St Rose: pierced rose, aisle windows, twin lights and deep three-arch porch', () => {
  const x = 10.947
  near(front(x + 0.55, 13.70).z, -0.31)
  assert.ok(front(x + 2.59, 13.53).z > 0.17)
  for (const s of [-1, 1]) {
    near(front(x + s * 8, 5.98).z, -0.293)
    for (const t of [-1, 1]) near(front(x + s * 3.43 + t * 0.302, 9.1).z, -0.342)
  }
  for (const s of [-1, 0, 1]) {
    const u = x + s * 3.45
    near(front(u + 0.07, 5.09).z, 0.036)
    near(front(u, 3.2).z, 0.173)
    assert.ok(front(u, 6.52).z > 1.2)
  }
  near(top(10.6, -1.65).y, 1.536)
  near(top(10.6, -4.2).y, 1.536 / 9)
})

test('St Rose: nave, aisle, cross ridge, crossing crown and two notches', () => {
  near(top(11.078, 8).y, 21.267)
  near(top(7.5, 12).y, 21.267 - 0.743 * 3.578)
  near(top(2.5, 7).y, 9.782 + 0.633 * 2.5)
  near(top(18.75, 6).y, 25.403 - 0.715 * 18.75)
  near(top(21, 22.75).y, 21.31)
  near(top(10.924, 22.61).y, 27.523)
  near(top(30, 6).y, 15.55)
  near(top(29, 30).y, 6.95)
  assert.equal(top(24.5, 4), undefined)
  assert.equal(top(29, 24), undefined)
})
