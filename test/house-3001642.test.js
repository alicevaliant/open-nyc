import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3001642.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Plymouth Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 3001642)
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

test('Plymouth Church: finite nondegenerate packed geometry', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i/3}`)
  }
})

test('Plymouth: measured front pitch, lower rear envelope and raised end', () => {
  near(top(12.78, 16), 18.64)
  near(top(2.78, 14), 14.665)
  near(top(22.78, 14), 14.665)
  near(top(10, 41.7), 15.375)
  near(top(20, 47.9), 13.283)
  near(top(12.5, 59.2), 17.07)
  assert.equal(top(23.7, 44), undefined)
  assert.equal(top(2.4, 57), undefined)
})

test('Plymouth: Orange Street lights, porch slope and open intervals between columns', () => {
  for (const x of [3.03, 8.46, 12.43, 16.36, 21.91]) near(hit(x + 0.31, 7.04, -3).kind, 9.375)
  for (const x of [8.46, 12.43, 16.36]) near(hit(x + 0.19, 11.24, -3).kind, 9.375)
  near(hit(6.42, 2.1, -3).d, -1.905, 0.01)
  near(hit(8.62, 2.1, -3).d, -0.193)
  near(top(8.61, -1.08), 4.765)
  near(top(8.61, -2.19), 0.11)
  assert.equal(top(8.61, -2.38), undefined)
})
