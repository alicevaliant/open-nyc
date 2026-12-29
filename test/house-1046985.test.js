import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1046985.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1046985))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1046985)(m)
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
const top = (x, d) => probe([x, 46, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('BIN 1046985 has finite, nondegenerate packed surfaces within budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed face ${i / 3}`)
  }
})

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

test('Street elevation: fitted outer pair edges land near the photographed corners', () => {
  const source = spec.sources[0]
  const check = projection(source.controlsPx, 23.299, 29.4)
  for (const [bay, row, l, t, r, b] of source.diagonalsPx) {
    const x = spec.fit.axes[bay], y = spec.fit.levels[row]
    check(x - 1.035, y + 0.99, l, t)
    check(x + 1.035, y - 0.99, r, b)
  }
})

test('East 90th: eight rows with paired end bays, single sash groups and four masonry strips', () => {
  for (const y of spec.fit.levels) {
    for (const [i, x] of spec.fit.axes.entries()) {
      const pair = i === 0 || i === 5
      for (const offset of pair ? [-0.5, 0.5] : [-0.69, 0.69]) {
        const hit = front(x + offset, y - 0.4)
        near(hit.z, -0.135)
        assert.equal(hit.kind, 9.375)
      }
      near(front(x, y - 0.4).z, pair ? -0.077 : 0)
    }
  }
  for (const x of [0.39, 4.36, 18.94, 22.91]) near(front(x, 9.65).z, 0.073)
})

test('51 East 90th: canopy spans a recessed door, with terrace, upper plate and rear rise', () => {
  near(front(11.31, 1.56).z, -0.22)
  near(front(5.3, 1.7).z, -0.24)
  near(top(11.65, -2.5).y, 2.972)
  assert.equal(top(11.65, -3.6), undefined)
  for (const [x, d, y] of [[5, 1.5, 28.02], [6, 4, 31.14], [14, 14, 34.39], [11.7, 14, 31.14],
    [21.13, 23.2, 40.03], [8, 24.6, 28.02], [2.44, 0.12, 30.94]]) near(top(x, d).y, y)
  assert.equal(top(2, 11), undefined)
  assert.equal(top(20, 12), undefined)
})
