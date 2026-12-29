import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006785.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1006785))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1006785)(m)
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

test('1006785 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 30000)
  for (const p of points) assert.ok(p.z < 2.1 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Stuyvesant: three upper bays, two shuttered windows and offset fanlight', () => {
  const photo = spec.sources[0]
  const check = projection(photo.controlsPx, 9.063, 12.02)
  for (const [row, bay, l, t, r, b] of photo.aperturesPx) {
    const entry = row === 0 && bay === 2
    const [y, h, w, ...axes] = spec.fit.levels[row ? row + 1 : entry ? 1 : 0]
    const x = axes[entry ? 0 : bay]
    check(x - w / 2, h, l, t)
    if (r) check(x + w / 2, y, r, b)
  }
  for (const x of [1.712, 4.392, 7.034]) {
    near(front(x, 6).z, -0.17)
    near(front(x, 10).z, -0.17)
    near(front(x, 10.78).z, -0.198)
  }
  near(front(4.443, 2.12).z, -0.17)
  near(front(5.36, 2.19).z, 0.099)
  near(front(7.51, 3.88).z, -0.27)
  near(front(7.51, 1.84).z, -0.182)
  near(top(7.4, -0.68).y, 1.1)
  assert.ok(top(7.4, -1.84).y < 0.2)
})

test('Stuyvesant: gable, two dormers, rear rise and lower wing', () => {
  near(top(4.5, 1).y, 12.981)
  for (const x of [2.96, 6.08]) near(top(x, 1).y, 15.146)
  near(top(5, 7.9).y, 16.7)
  near(top(5, 10).y, 15.504)
  near(top(4, 14).y, 14.56)
  near(top(7, 17).y, 10.15)
  assert.equal(top(4.9, 17), undefined)
})
