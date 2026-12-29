import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4540097.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4540097))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 4540097)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.9, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
const top = (x, d) => probe([x, 54, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('4540097 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Aquatic Center: roof follows all 25 laser sections with two separately supported mast heads', () => {
  for (const [i, h] of spec.fit.roofElevation.entries()) near(top(-104 + i * 6, 22).y, h - 2.59)
  for (const d of [14.5, 33]) near(top(-42.63, d).y, 39.54)
  near(top(-50, 49).y, 9.5)
  near(top(10, 50).y, 13.78)
  near(top(6, 2).y, 4.58)
})

test('Aquatic Center: project measured edges, mast peaks and curtain wall break into west photograph', () => {
  const [a, b, h, t, focal, u, v] = spec.fit.camera
  const project = (x, y, d) => {
    const w = (d - b) * Math.cos(t) - (x - a) * Math.sin(t)
    return [u + focal * ((x - a) * Math.cos(t) + (d - b) * Math.sin(t)) / w, v - focal * (y - h) / w]
  }
  for (const [x, d, s, q] of [[-104, 4, 111, 231], [-42.63, 14.5, 297, 76], [-42.63, 33, 360, 94], [42.8, 3.15, 797, 117]]) {
    const [i, j] = project(x, top(x, d).y, d)
    assert.ok(Math.hypot(i - s, j - q) < 10, `${i},${j}`)
  }
  for (const [x, s, q] of [[-14, 363, 202], [-0.7, 430, 196], [17.7, 550, 183], [31.74, 673, 173]]) {
    const [i, j] = project(x, 10.62, 5.29)
    assert.ok(Math.hypot(i - s, j - q) < 4)
    near(front(x, 10.35, 12).kind, 9.375)
    assert.notEqual(front(x, 10.76, 12).kind, 9.375)
  }
  for (const [i, x] of spec.fit.mullions.entries()) {
    const hit = front(x, 8.12, 12)
    near(hit.z, -5.26)
    const [s] = project(hit.x, hit.y, -hit.z)
    assert.ok(Math.abs(s - spec.fit.mullionU[i]) < 0.3)
  }
  near(front(-41.25, 8).kind, 9.375)
  near(front(38.1, 12.88).kind, 9.375)
})
