import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1051499.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1051499))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1051499)(m)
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

test('Fifth Avenue: exact production ring, finite and non-degenerate', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('South wing: projected opening heads in the photograph', () => {
  const { controlsPx, headsPx } = spec.sources[0]
  const check = projection(controlsPx, 19.036, 27.12)
  for (const [i, row] of headsPx.entries()) for (const [j, mark] of row.entries()) {
    if (mark) check(spec.fit.axes[j], spec.fit.levels[i][1], ...mark)
  }
})

test('Fifth Avenue: both recessed arcades, middle lights, fans and glazed lobby', () => {
  for (const [x, z] of [[0, 0], [42.946, 0.452]]) {
    for (const axis of spec.fit.axes) {
      near(front(x + axis + 0.12, 3.91).z, z - 0.229)
      near(front(x + axis + 0.12, 12.342).z, z - 0.229)
      near(front(x + axis + 0.172, 25.438).z, z - 0.229)
    }
    near(front(x + 4.78, 24.621).z, z + 0.125)
    near(front(x + 7.804, 22.173).z, z + 0.229)
  }
  near(front(30.229, 2.9).z, -12.038)
  near(top(30, 14).y, 5.848)
  assert.equal(top(31, 7), undefined)
})

test('Separate decks under light frames; tall pair flanks the lower link; rear recesses open', () => {
  near(top(6.523, 10.667).y, 27.26)
  near(top(54.59, 19.899).y, 27.26)
  near(top(9.639, 14).y, 32.842)
  near(top(52.883, 14).y, 32.833)
  near(top(20, 33).y, 36.784)
  near(top(33, 31).y, 33.215)
  near(top(41.5, 33).y, 36.894)
  near(top(33, 44).y, 9.952)
  near(top(32, 56).y, 16.717)
  assert.equal(top(19, 51), undefined)
  assert.equal(top(43, 51), undefined)
})
