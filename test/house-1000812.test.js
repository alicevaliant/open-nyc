import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000812.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000812))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1000812)(m)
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
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1000812 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('42 Broadway: thirteen recessed bays, stepped relief, arched entrance and arcade', () => {
  for (let i = -5; i <= 5; i++) {
    const x = 17.55 + 2.445 * i
    const hit = front(x, 35.8)
    assert.ok(hit.kind > 9.125)
    near(hit.z, -0.25)
    assert.ok(front(x, 63.72).z > 0.1)
  }
  for (const x of [2.05, 33.02]) near(front(x, 35.8).z, -0.11)
  near(front(17.55, 8.24).z, 0.48)
  near(front(17.55, 9.66).z, 0.78)
  for (const [x, h] of [[18.77, 30.33], [21.21, 26.84], [23.66, 20.03]]) near(front(x, h).z, 0.67)
})

test('Broadway to New Street: stepped roof, rear wings and inset court', () => {
  for (const [x, depth, y] of [
    [13, 6, 74.87], [6.6, 7, 81.31], [10, 20, 77.08], [23, 21, 84.18],
    [8, 37, 85.1], [6, 45, 79.31], [17, 43, 16.94], [20, 53, 11.32], [25, 48, 74.85],
  ]) near(top(x, depth).y, y)
  assert.equal(top(10, 57), undefined)
})

test('42 Broadway: preserve the three storefront planes below the photographed arch', () => {
  for (const [l, r] of [[1.55, 6.73], [8.29, 15.37], [29.99, 33.99]]) {
    for (const h of [0.5, 2.5, 3.9]) for (let x = l; x < r; x += 0.3) near(front(x, h).z, 0)
  }
})

test('42 Broadway: packed opening controls reproject to the photographed elevation', () => {
  const marks = spec.sources[0].marksPx
  const targets = [
    [17.544, 8.12], [12.874, 9.78], [22.214, 9.78], [5.319, 63.59], [29.769, 63.59],
    [17.544, 30], [4.694, 22.515], [16.919, 22.515], [18.169, 20.485],
    [9.584, 19.015], [10.834, 16.985], [14.474, 26.015], [20.614, 23.985],
  ]
  for (const [i, [x, h]] of targets.entries()) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - h) < 0.002 && p.z > -0.01)
    assert.ok(p, `missing control ${i}`)
    const [u, v, w] = spec.fit.projection.map(([a, b, c]) => a * p.x + b * p.y + c)
    assert.ok(Math.hypot(u / w - marks[i][0], v / w - marks[i][1]) < 6)
  }
})
