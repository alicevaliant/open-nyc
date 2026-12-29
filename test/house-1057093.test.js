import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057093.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1057093))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
assert.equal(match(feature, [rings[0].slice(1)], spec.bin), undefined)
const m = new Batch()
match(feature, rings, 1057093)(m)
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

test('1057093 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 2 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Chateaux: pairs flank a central quartet; the fourth-story cornice carries an iron balcony', () => {
  const { fit, sources: [{ controlsPx, checksPx }] } = spec
  const width = Math.hypot(...spec.ring[0].map((v, i) => spec.ring[1][i] - v)) * TILE / 4096
  const check = projection(controlsPx, width, 28.05)
  const controls = [[1, 3], [4, 3], [5, 3], [6, 2], [4, 4], [6, 1], [7, 0]]
  for (const [j, [i, row]] of controls.entries()) {
    const x = fit.axes[i], y = fit.levels[row] + 1
    check(x, y, ...checksPx[j])
    const glass = front(x + 0.17, y)
    near(glass.kind, 9.375)
    near(glass.z, -0.22)
  }
  near(front(width / 2, 1.95).z, -0.56)
  near(front(8.5, 15.84).z, 0.98)
  near(front(8, 28.67).z, 1.14)
  near(top(6, 5).y, 27.47)
  near(top(8.5, 15).y, 35.58)
  near(top(15, 19).y, 33.82)
  near(top(19, 22).y, 27.47)
  assert.equal(top(4, 13), undefined)
  assert.equal(top(21, 13), undefined)
})
