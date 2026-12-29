import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008823.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1008823))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1008823)(m)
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
const top = (x, d) => probe([x, 115, -d], [0, -1, 0])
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

test('1008823 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 1.2 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Washington Place and Greene: corner groups and detached sash planes', () => {
  const photo = spec.sources[0], { washington, greene, sills, cornice } = spec.fit
  const check = projection(photo.washingtonPx, 30.1307, cornice)
  check(washington[5], sills[2], 65, 399)
  check(washington[9], sills[1], 176, 414)
  check(washington[11], sills[6], 245, 125)
  const side = projection(photo.greenePx, 31.38, cornice)
  side(greene[0], sills[0], 288, 478)
  side(greene[3], sills[2], 356, 378)
  side(greene[5], sills[5], 397, 287)
  for (const x of washington) near(front(x, 14.2).z, -0.27)
  for (const d of greene) {
    const q = probe([33, 14.2, -d], [-1, 0, 0])
    assert.ok(q.kind > 9 && Math.abs(q.x - (30.13 + 0.0086 * d - 0.27)) < 0.01)
  }
  near(front(26.5, 38.96).z, -0.27)
  near(front(20, 4.2).z, 0.31)
  near(front(29.73, 17).z, 0.36)
})

test('Brown Building: double setback, high interior and main roof', () => {
  near(top(10, 1).y, 41.22)
  near(top(29, 15).y, 41.22)
  near(top(10, 12).y, 43.89)
  near(top(10, 19).y, 50.93)
})
