import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1051479.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1051479))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1051479)(m)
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
const top = (x, d) => probe([x, 52, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('East 98th: fitted portal and adjacent sash on the exact school ring', () => {
  assert.ok(index.length < 36000)
  near(front(15.45, 0.1).z, 1.02)
  near(front(15.45, 0.3).z, 0.73)
  near(front(14.22, 0.65).z, 0.615)
  near(front(16.68, 3.96).z, 0.579)
  near(front(15.45, 4.55).z, 0.66)
  near(front(15.45, 3.9).z, 0.24)
  near(front(12.35, 1.09).z, 0.16)
  near(front(12.35, 2).z, 0.065)
  assert.equal(front(12.4, 2).kind, 9.375)
})

test('East 98th: stepped upper roofs, narrow high stack and low rear wing', () => {
  near(top(15, 1).y, 32.5)
  near(top(15, 7).y, 34.6)
  near(top(3, 7).y, 40.3)
  near(top(3, 11).y, 45)
  near(top(15, 24).y, 7.2)
  assert.equal(top(3, 24), undefined)
})

test('East 98th: adjacent heads and arch at the fitted photograph controls', () => {
  const axis = new Vector3(400, 156, 500).normalize()
  const up = new Vector3(-19, -1550, 500).normalize()
  const normal = new Vector3().crossVectors(up, axis)
  // Flatten projecting trim to the wall for the planar fit.
  for (const [x, y, u, v] of [
    [11.715, 3.587, 40, 259], [17.915, 3.393, 302, 367],
    [21.015, 3.296, 363, 393], [15.45, 3.85, 223, 314],
  ]) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.002 && p.z > 0)
    assert.ok(p)
    const q = normal.clone().multiplyScalar(5.58)
      .addScaledVector(axis, p.x - 8.73).addScaledVector(up, p.y - 0.705)
    assert.ok(Math.hypot(250 + 500*q.x/q.z - u, 333 + 500*q.y/q.z - v) < 7)
  }
})
