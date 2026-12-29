import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079026.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Bialystoker: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1079026)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('Bialystoker: packed triangles remain finite, bounded and non-degenerate', () => {
  assert.ok(index.length < 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -0.2 && x < 21 && y > -1.22 && y < 16.34 && z > -3.87 && z < 26.8)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Bialystoker: paired roof slopes and separate rear extension', () => {
  for (const d of [2, 8, 20]) {
    near(top(1.7, d), 12.174)
    near(top(8.5, d), 15.51)
    near(top(15, d), 12.344, 0.01)
  }
  near(top(19.6, 20), 8.99)
  near(top(15, 24), 8.99)
  assert.equal(top(19.6, 19), undefined)
  assert.equal(top(7, 23), undefined)
})

test('Bialystoker: three individual ranks with deep leaded and fan lights', () => {
  for (const x of [3.59, 8.53, 13.46]) {
    const glass = hit(x + 0.089, 6.09, -1)
    near(glass.d, 0.207)
    near(glass.kind, 9.375)
    near(hit(x + 0.068, 9.31, -1).d, 0.207)
    near(hit(x, 9.67, -1).d, -0.116)
    near(hit(x, 4.61, -1).d, 0.237)
    near(hit(x, 4.83, -1).d, -0.116)
    near(hit(x + 0.47, 1.58, -1).d, 0.192)
  }
  near(hit(8.5, 12.77, -1).d, 0.233)
})

test('Bialystoker: paired stairs leave lower central opening and sidewalk clear', () => {
  for (const x of [4.7, 11.47]) {
    near(top(x, -1.1), 1.445)
    for (let i = 1; i <= 7; i++) near(top(x, -1.51 - 0.308 * i), 1.445 * (8 - i) / 8)
    assert.equal(top(x, -3.95), undefined)
  }
  near(hit(8.73, 0.74, -4).d, -1.31)
})
