import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035434.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1035434))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1035434)(m)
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
const top = (x, d) => probe([x, 220, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('one nominated polygon, finite mesh under the individual budget', () => {
  assert.ok(index.length > 0 && index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

const { fit, sources: [photo] } = spec
function project({ x, y, z }) {
  const [u, v, w] = fit.projection.map(([a, b, c, d]) => a * x + b * y - c * z + d)
  return [u / w, v / w]
}
function corner(i) {
  const [u, v] = spec.ring[i]
  return new Vector3((u - a[0]) * TILE / 4096, fit.screen, (v - a[1]) * TILE / 4096)
    .applyAxisAngle(new Vector3(0, 1, 0), angle)
}
function packed(p) {
  const hit = points.find(q => p.distanceToSquared(q) < 0.002 ** 2)
  assert.ok(hit, p.toArray().join(', '))
  return hit
}

test('both staggered parapets register with the seven roof controls', () => {
  const indices = [10, 11, 12, 14, 15, 0, 1]
  photo.roofPx.forEach(([x, y], i) => {
    const [u, v] = project(packed(corner(indices[i])))
    assert.ok(Math.hypot(x - u, y - v) < 7)
  })
  near(top(12, 1.3).y, 180.27)
  near(top(15, 20).y, 187.42)
  near(top(16, 0.04).y, 185.93)
})

test('near chamfer: six glass divisions and the measured horizontal repeats', () => {
  const l = packed(corner(15)), r = packed(corner(0))
  for (let i = 0; i <= 6; i++) {
    const p = packed(l.clone().lerp(r, i / 6))
    const [u, v] = project(p)
    const [s, t] = project(new Vector3(p.x, 0, p.z))
    for (const [y, ...xs] of photo.chamferPx) {
      const delta = u + (s - u) * (y - v) / (t - v) - xs[i]
      assert.ok(Math.abs(delta) < 4, `${i}: ${delta}`)
    }
  }
  const normal = new Vector3().subVectors(r, l).normalize().applyAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2)
  const joints = [4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  photo.coursePx.forEach((v, i) => {
    const point = p => packed(p.clone().setY(184.61 - joints[i] * 3.79).addScaledVector(normal, 0.038))
    const [, y] = project(point(l).clone().lerp(point(r), 0.5))
    assert.ok(Math.abs(v - y) < 4, `${i}: ${v} vs ${y}`)
  })
})
