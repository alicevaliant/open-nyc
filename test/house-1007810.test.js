import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007810.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1007810))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1007810)(m)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('1007810 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 2.24 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Sullivan: the packed reveals retain eleven openings and the left arch', () => {
  const { controlsPx, aperturesPx } = spec.sources[0]
  const check = projection(controlsPx, 7.298, 15.7)
  const holes = spec.fit.levels.flatMap(([y, h, w, ...axes]) => axes.map(x => [x - w / 2, y, x + w / 2, h]))
  holes.push(spec.fit.entry)
  assert.equal(holes.length, 12)
  for (const [i, [l, y, r, h]] of holes.entries()) {
    const [left, top, right, bottom] = aperturesPx[i]
    const x = (l + r) / 2, mid = (y + h) / 2, u = (left + right) / 2, v = (top + bottom) / 2
    for (const a of [l, r]) for (const b of [y, h]) {
      assert.ok(points.some(p => Math.hypot(p.x - a, p.y - b, p.z) < 0.001))
    }
    check(x, h, u, top)
    check(x, y, u, bottom)
    check(l, mid, left, v)
    check(r, mid, right, v)
    if (i < 11) near(front(x, y + 0.42, 0.25).z, -0.146)
  }
  near(front(1.2, 4.01).z, -0.258)
  near(front(1.2, 2.2).z, -0.202)
  near(front(4.76, 2.3).z, 0.062)
  near(probe([1, 2, 0.46], [0, -1, 0]).y, 1.152)
})

test('Sullivan: independent escape decks, shallow falling roof and narrow raised section', () => {
  for (const [x, y] of [[1.2, 5.62], [2.65, 9.09], [3.57, 12.09]]) near(probe([x, y + 0.35, 0.77], [0, -1, 0]).y, y)
  near(top(4, 1.3).y, 15.305)
  near(top(4, 9).y, 14.972)
  near(top(1.5, 6).y, 17.94)
  assert.equal(top(1.5, 13.5), undefined)
})
