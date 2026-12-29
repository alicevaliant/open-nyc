import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003077.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('149 Mulberry Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1003077)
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

test('149 Mulberry Street: packed elevations stay finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -0.01 && x < 8.57 && y > -1.21 && y < 13.05 && z > -0.17 && z < 21.18)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('149 Mulberry Street: two dormers on broken slopes and a stepped L at rear', () => {
  for (const x of [2.43, 5.15]) {
    near(top(x, 1.4), 11.37)
    near(hit(x + 0.18, 10.51, -1).kind, 9.375)
  }
  near(top(3.7, 1.4), 9.978)
  near(top(3.7, 6.74), 13.04)
  near(top(3.7, 9), 12.15)
  near(top(2, 15), 9.44)
  near(top(4, 15), 5.34)
  near(top(6, 19), 4.78)
  assert.equal(top(4, 19), undefined)
})

test('149 Mulberry Street: three inset sash over an unobstructed storefront plane', () => {
  for (const x of [1.21, 3.55, 6]) {
    const upper = hit(x, 6.19, -1)
    near(upper.kind, 9.375)
    near(upper.d, 0.17)
    near(hit(x, 2, -1).d, 0)
  }
  for (const { y, z } of points) if (y < 4.6) assert.ok(z > -0.006)
})
