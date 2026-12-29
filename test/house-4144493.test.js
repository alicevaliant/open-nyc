import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4144493.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4144493))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 4144493)(m)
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

test('4144493 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})


test('76th Avenue: low entry, three successive terraces, rear steps and open court', () => {
  for (const [d, h] of [[2, 5.5], [6, 15.79], [10, 19.11], [18, 22.46], [32, 19.11], [45, 15.79], [49, 5.5]])
    near(top(10, d).y, h)
  near(top(2, 16).y, 19.11)
  near(top(29, 37).y, 9.1)
  near(top(26, 8).y, 0.78)
  near(top(39, 1.6).y, -0.03)
  for (let j = 1; j <= 5; j++) {
    const run = (j - 0.5) * 0.31 / Math.hypot(6.3, 6.35)
    near(top(37.45 + 6.35 * run, 3.175 - 6.3 * run).y, 0.78 * (1 - j / 6))
  }
})

test('147th Street: packed fanlight crowns and stepped window heads agree with the source projection', () => {
  const [cx, cd, h, az, el, sl, f] = spec.fit.photoPose
  function check(p, u, v) {
    const x = p.x - cx, d = -p.z - cd, y = p.y - h
    const a = x * Math.cos(az) + d * Math.sin(az)
    const b = -x * Math.sin(az) + d * Math.cos(az)
    const s = f / (b * Math.cos(el) + y * Math.sin(el))
    const t = y * Math.cos(el) - b * Math.sin(el)
    const px = 480 + s * (a * Math.cos(sl) + t * Math.sin(sl))
    const py = 360 - s * (t * Math.cos(sl) - a * Math.sin(sl))
    assert.ok(Math.hypot(px - u, py - v) < 7, `${px},${py} vs ${u},${v}`)
  }
  for (const [d, u, v] of [[24.02, 708, 456], [38.88, 891, 475]]) {
    const p = points.find(p => p.x > 39 && Math.abs(p.z + d) < 0.05 && Math.abs(p.y - 7.55) < 0.002)
    check(p, u, v)
  }
  for (const [d, u, v] of [[10.14, 238, 349], [13.54, 292, 355], [16.94, 340, 363], [20.34, 392, 369]]) {
    const row = points.filter(p => p.x > 17.8 && p.x < 18.3 && Math.abs(p.z + d) < 0.9 && Math.abs(p.y - 14.51) < 0.002)
    assert.ok(row.length)
    const center = row.reduce((p, q) => p.add(q), new Vector3()).divideScalar(row.length)
    check(center, u, v)
  }
  const west = (y, d) => probe([44, y, -d], [-1, 0, 0])
  for (const d of [24.02, 31.45, 38.88]) {
    assert.ok(west(3.72, d + 0.35).kind > 9.125)
    assert.equal(west(7.82, d).kind, 0)
  }
})
