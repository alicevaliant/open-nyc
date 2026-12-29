import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001110.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001110))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001110)(m)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 4, `missed ${u},${v}`)
  }
}

test('1001110 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('John Street: three recessed lights, barred basements and central porch', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 12.8173, 11.7)
  for (const point of photo.controlsCheck) check(...point)
  for (const x of spec.fit.axes) {
    assert.ok(front(x + 0.23, 6.17).z < -0.14)
    assert.ok(front(x + 0.15, 9.53).z > 0)
  }
  for (const x of [2.13, 10.87]) {
    near(front(x, 0.84).z, 0.018)
    near(front(x + 0.08, 0.84).z, -0.2)
    near(front(x, 3.08).z, 0.18)
  }
  near(front(6.2, 2.4).z, -0.287)
  near(front(6.2, 3.8).z, 0.73)
  near(front(6.2, 3.9).z, 0.78)
})

test('John Street: roof slopes on both sides of the ridge, stepped rise behind the gable', () => {
  near(top(5.756, 5).y, 14.18 - 0.327 * 0.387)
  near(top(6.26, 10.5).y, 15.82)
  near(top(7.37, 10.5).y, 14.87)
  near(top(3, 4).y, 14.18 - (6.40865 - 0.0653 * 4 - 3) * (14.18 - 11.7) / 6.40865)
  near(top(9, 4).y, 14.18 - (9 - 6.40865 + (12.8173 - 11.443) * 4 / 23.781) * (14.18 - 12.28) / 6.40865)
})
