import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1044191.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1044191))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1044191)(m)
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

test('the packed shell and trim fit within the study budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 6, `missed ${u},${v}`)
  }
}

test('79th Street: canopy and two different recessed portals', () => {
  near(front(5.94, 2.95).z, 1.16)
  near(front(5.12, 1.6).z, -0.421)
  near(front(11.96, 1.3).z, -0.058)
  near(front(7.73, 0.59).z, 0.042)
  near(front(7.73, 2.18).z, 0)
  const photo = spec.sources[0]
  const check = projection(photo.streetPx, 32, spec.fit.parapet)
  const [[l, r, y], [a, b, h]] = spec.fit.portals
  const [strip, door] = photo.portalPx
  check(l, spec.fit.parapet, ...strip[0])
  check(r, spec.fit.parapet, ...strip[1])
  check(l, y, ...strip[2])
  check(r, y, ...strip[3])
  check(a, h, ...door[0])
  check(b, h, ...door[1])
})

test('Second Avenue: thirteen axes, five staggered ranks and continuous high glass', () => {
  const photo = spec.sources[0]
  const [x, pitch, y, step] = spec.fit.screen
  const check = projection(photo.annexPx, 14.6, spec.fit.annex)
  const fromAvenue = (u, h) => probe([-2, h, -30.992 + u], [1, 0, 0])
  for (let i = 0; i < 13; i++) {
    const u = x + pitch * i
    check(u, y, ...photo.screenCentersPx[i])
    for (let row = 0; row < 5; row++) {
      const height = y - row * step
      assert.equal(fromAvenue(u + 0.1, height).kind, 9.375)
      assert.equal(fromAvenue(u + 0.5, height).kind, 0)
      assert.ok(fromAvenue(u + 0.5, height).x < -0.21)
      if (i < 12) assert.ok(fromAvenue(u + 0.5, height + step / 2).x > 0.07)
    }
  }
  assert.equal(fromAvenue(5.6, 15.1).kind, 9.375)
})

test('lower west roof behind a continuous parapet and notched upper return', () => {
  near(top(6, 0.31).y, 12.37)
  near(top(25, 0.31).y, 12.37)
  near(top(6, 6).y, 11.09)
  near(top(25, 6).y, 8.82)
  near(top(25, 20).y, 17.1)
  near(top(12, 29).y, 19.59)
  near(top(29, 25).y, 19.65)
  near(top(29, 14).y, 13.79)
  assert.equal(top(31, 28), undefined)
})
