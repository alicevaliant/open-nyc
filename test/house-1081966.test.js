import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1081966.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('290 Henry Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1081966)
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

test('290 Henry Street: only the exact duplicate in the northern buffer is suppressed', () => {
  const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
  const select = studiesFor('4824,6159')
  const f = [...features(tile.building)].find(f => f.id === 36976950)
  const ring = f.loadGeometry().find(r => select(f, [r], spec.bin))
  assert.ok(ring)
  assert.equal(select(f, [ring], spec.bin + 1), undefined)
  const empty = new Batch()
  select(f, [ring], spec.bin)(empty)
  assert.equal(empty.indices.length, 0)
})

test('290 Henry Street: pitched nave narrows and steps down to two rear levels', () => {
  near(top(10.24, 18), 14.87, 0.02)
  near(top(2, 18), 10.85, 0.02)
  near(top(10.19, 30), 14.87, 0.02)
  near(top(2, 30), 9.04)
  near(top(17, 30), 5.53)
  near(top(10.17, 33), 9.04)
})

test('290 Henry Street: three doors below pointed glazing; upper light and louver on tower', () => {
  assert.ok(index.length / 3 < 12000)
  for (const [x, depth] of [[3.41, 0.06], [10.2, 0.57], [17.01, 0.06]]) {
    near(hit(x + 0.22, 6, -4).d, -depth)
    assert.equal(hit(x + 0.22, 6, -4).kind, 9.375)
    near(hit(x + 0.34, 2.2, -4).d, -depth - 0.085)
  }
  near(top(10.2, 3), 19.43)
  near(top(3, -1.54), 0.3)
  near(hit(10.39, 14.1, -4).d, -0.57)
  near(hit(10.32, 16.54, -4).d, -0.62)
})

test('Packed study stays in budget with finite, nondegenerate faces', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    const area = tri.getArea()
    assert.ok(area > 1e-9 && Number.isFinite(area), `triangle ${i / 3}`)
  }
})
