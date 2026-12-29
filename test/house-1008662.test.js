import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008662.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1008662))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1008662)(m)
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
const top = (x, d) => probe([x, 64, -d], [0, -1, 0])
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 4.5, `missed ${u},${v}`)
  }
}

test('1008662 stays in the packed mesh budget without collapsed faces', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('61 Washington Square South: two measured rows retain their paired glazing and divider', () => {
  const { axes, sills, pairWidth, height } = spec.fit
  const { controlsPx, aperturesPx } = spec.sources[0]
  const check = projection(controlsPx, 21, 13.01)
  for (const [i, [l, t, r, b]] of aperturesPx.entries()) {
    const x = axes[i % 6], y = sills[1 + Math.floor(i / 6)]
    check(x - pairWidth / 2 - 3.62, y + height - 10.71, l, t)
    check(x + pairWidth / 2 - 3.62, y - 10.71, r, b)
    near(front(x, y + 1).z, -7.455)
    for (const dx of [-0.54, 0.54]) near(front(x + dx, y + 1).z, -7.596)
  }
})

test('61 Washington Square South: canopy rises behind fascia, bowed terrace and deep side opening', () => {
  near(front(12, 2).z, -1.62)
  near(front(12, 3.26).z, 0.12)
  assert.ok(front(12, 5.7).z < front(12, 4).z)
  near(front(22.4, 2).z, -3.17)
  near(front(26.4, 2).z, 0)
  assert.ok(front(14.5, 11.22).z > front(9, 11.22).z + 0.73)
})

test('61 Washington Square South: low podium, tower steps and rear descent', () => {
  near(top(3, 4).y, 6.34)
  near(top(14, 8).y, 36.72)
  near(top(14, 10).y, 41.28)
  near(top(14, 13).y, 46.45)
  near(top(22, 18).y, 49.97)
  near(top(14, 50).y, 49.97)
  near(top(14, 61).y, 18.64)
})
