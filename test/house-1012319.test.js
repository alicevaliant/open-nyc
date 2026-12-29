import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1012319.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('154 Eleventh Avenue: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1012319)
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

test('154 Eleventh Avenue: packed triangles remain finite, bounded and non-degenerate', () => {
  assert.ok(index.length < 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -0.51 && x < 32 && y > -1.22 && y < 18.22 && z > -0.51 && z < 32)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Eleventh: two rows of 13 deep openings, lintels and intervening brick', () => {
  for (let i = 0; i < 13; i++) {
    const x = 1.28 + 2.028 * i
    for (const y of [5.35, 9.17]) {
      const glass = hit(x, y + 0.78, -1)
      near(glass.d, 0.156)
      near(glass.kind, 9.375)
      near(hit(x, y + 2.53, -1).d, -0.046)
      near(hit(x + 0.88, y + 0.36, -1).d, 0)
    }
  }
  for (const x of [1.88, 6.37, 12.53, 18.71]) near(hit(x, 1.31, -1).d, -0.037)
  for (const x of [2.4, 7, 13]) near(hit(x, 0.89, -1).d, 0.213)
  near(hit(19.87, 1, -1).d, 0.234)
  near(hit(24.2, 1, -1).d, 0.372)
})

test('Eleventh: clipped street corner, setback deck and paired higher returns', () => {
  near(top(10, -0.35), 13.47)
  near(top(5, 3), 14)
  near(top(13.25, 10), 16.65)
  near(top(19, 8), 18.21)
  near(top(29, 3), 14)
  assert.equal(top(30.1, 0.25), undefined)
  assert.equal(top(5, -0.6), undefined)
})
