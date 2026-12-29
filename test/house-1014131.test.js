import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1014131.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Emunath Israel: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1014131)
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

test('Emunath Israel: packed triangles remain finite, bounded and non-degenerate', () => {
  assert.ok(index.length < 3 * 9000)
  for (const { x, y, z } of points) assert.ok(x > -0.08 && x < 15.09 && y > -1.21 && y < 18.02 && z > -0.53 && z < 25.55)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Emunath Israel: two cross slopes meet behind the four projecting caps', () => {
  for (const d of [1.1, 12, 23.8]) {
    near(top(2, d), 12.9, 0.012)
    near(top(7.744, d), 17.996)
    near(top(12, d), 14.25, 0.012)
  }
  for (const x of [0.41, 4.02, 11.53, 14.61]) near(top(x, 0.08), 15.772)
  near(top(1.36, 0.187), 15.216)
  near(top(2, 0.187), 14.561)
  assert.equal(top(8, 25.65), undefined)
})

test('Emunath Israel: leaded lights behind three independent arched reveals', () => {
  for (const x of [2.1, 7.355, 13.175]) {
    const crown = x === 7.355 ? 12.48 : 10.24
    const glass = hit(x + 0.11, crown - 0.202, -1)
    near(glass.d, 0.212)
    near(glass.kind, 9.375)
    near(hit(x, crown + 0.15, -1).d, -0.086)
    near(hit(x, crown + 0.427, -1).d, 0)
  }
  near(hit(7.85, 5.21, -1).d, 0.067)
  near(hit(4.02, 9, -1).d, -0.341)
  near(hit(4.02, 11, -1).d, -0.177)
})

test('Emunath Israel: brass foot plates, threshold and lower barred openings', () => {
  near(hit(7.355, 0.21, -1).d, 0.228)
  near(hit(7.355, 0.08, -1).d, -0.329)
  near(hit(7.355, 1.2, -1).d, 0.257)
  for (const x of [2.229, 13.243]) near(hit(x, 1.281, -1).d, 0.033)
})
