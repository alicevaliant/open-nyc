import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3336006.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature && f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3336006))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3336006)(m)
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

test('3336006 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 1.6 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Goldman Center: two slender windows flanking an arched casement and lantern-lit portal', () => {
  const { fit, sources: [{ controlsPx, marksPx }] } = spec
  const [l, x, r] = fit.axes
  const project = projection(controlsPx, fit.width, fit.cornice)
  const scale = fit.cornice / 10.16
  for (const [u, sill, marks] of [[l, 1.66, marksPx.left], [r, 1.59, marksPx.right]]) {
    project(u - 0.342, sill * scale, ...marks[0])
    project(u + 0.342, sill * scale, ...marks[1])
    project(u, 8.552 * scale, ...marks[2])
    near(front(u + 0.125, 2.4 * scale).z, -0.225)
  }
  project(x - 0.99, 5 * scale, ...marksPx.sill[0])
  project(x + 0.99, 5 * scale, ...marksPx.sill[1])
  project(x, 9.02 * scale, ...marksPx.center[2])
  project(x, 3.735 * scale, ...marksPx.door[2])
  project(5.55, fit.crest, ...marksPx.peak[0])
  near(front(x + 0.26, 6.3 * scale).z, -0.294)
  near(front(x + 0.26, 6.3 * scale).kind, 9.375)
  near(front(x + 0.26, 2.15 * scale).z, -0.39)
  near(front(x + 1.24, 2.8 * scale).z, 0.399)
  near(top(x + 0.2, -0.38).y, 0.66 * scale)
})

test('Kane Street: the court stays open between two separately fitted roof profiles', () => {
  near(top(5.55, 2).y, 13.02)
  near(top(1, 2).y, 8.92)
  near(top(5, 12).y, 12.297)
  assert.equal(top(12, 12), undefined)
  near(top(12, 24).y, 8.88)
  near(top(21, 20).y, 14.463)
  near(top(30, 20).y, 13.723)
  near(top(33, 3).y, 24.432)
})
