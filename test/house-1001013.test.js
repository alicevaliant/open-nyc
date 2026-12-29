import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001013.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001013))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001013)(m)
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
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001013 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Cedar: main deck, raised rear roof and central high cluster, with a step down before William', () => {
  for (const [x, d] of [[3, 4], [27, 2], [34, 6]]) near(top(x, d).y, 38.17)
  for (const [x, d] of [[3, 6], [27, 8]]) near(top(x, d).y, 41.91)
  near(top(15.5, 8).y, 47.21)
})

test('Cedar: five broad upper arches over paired windows, changing to a single end opening', () => {
  const { axes, paired, projection } = spec.fit
  const [a, b, c, d, e, f, g, h] = projection
  const mark = (x, y, [u, v]) => {
    const scale = g * x + h * y + 1
    assert.ok(Math.hypot((a * x + b * y + c) / scale - u, (d * x + e * y + f) / scale - v) < 5)
  }
  const photo = spec.sources[0]
  assert.equal(axes.length, 6)
  for (const [j, x] of axes.entries()) {
    mark(x, 15.6, photo.pairMidpointsPx[j])
    near(front(x, 10.87).kind, 9.375)
    assert.notEqual(front(x + 1.49, 10.87).kind, 9.375)
    for (const y of paired) {
      for (const side of [-1, 1]) near(front(x + side * 0.99, y + 0.62).kind, 9.375)
      near(front(x, y + 0.62).z, 0)
    }
    if (!j) continue
    mark(x, 11.19, photo.lowerCrownsPx[j - 1])
    mark(x, 30.48, photo.upperCrownsPx[j - 1])
    const fan = front(x, 30.16)
    near(fan.kind, 9.375)
    near(fan.z, -0.38)
    for (const dx of [-1.36, 0, 1.36]) near(front(x + dx, 33.3).kind, 9.375)
  }
  near(front(3.8, 33.18).kind, 9.375)
  near(front(2.44, 33.18).z, 0)
  near(front(32.54, 4.02).kind, 9.375)
  near(front(26.57, 4.02).z, 0)
})

test('William: recessed double corner door, three projecting steps and a separate entrance', () => {
  const u = -Math.cos(angle), v = Math.sin(angle)
  const width = Math.hypot(61, 50) * TILE / 4096
  function corner(x, y, z) {
    return [width + u * x - v * z, y, v * x + u * z]
  }
  const entrance = probe(corner(0.44, 2.4, 3), [v, 0, -u])
  near(entrance.kind, 9.375)
  for (const [j, z] of [0.24, 0.55, 0.91].entries()) {
    near(probe(corner(0.68, 2, z), [0, -1, 0]).y, 0.51 - j * 0.17)
  }
  near(probe([40, 2.45, -7.37], [-1, 0, 0]).kind, 9.375)
})
