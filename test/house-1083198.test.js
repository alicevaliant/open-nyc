import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083198.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Blackwell House: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1083198)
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
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.9, (dz * x - dx * z) / span))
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

test('Blackwell House: packed triangles remain finite, bounded and non-degenerate', () => {
  assert.ok(index.length < 3 * 9000)
  for (const { x, y, z } of points) assert.ok(x > 0.13 && x < 19.37 && y > -1.03 && y < 11 && z > -4.62 && z < 11.1)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Blackwell House: four main dormers, two stacks, lower east roof and paired wing dormers', () => {
  for (const x of [0.73, 13.06]) near(top(x, 4.135), 10.99)
  for (const x of [4.28, 9.5]) near(top(x, 1), 9.99)
  for (const x of [4.58, 9.856]) near(top(x, 7), 9.99)
  near(top(7, 1), 8.27)
  near(top(7, 4.166), 9.916)
  near(top(7, 7), 8.52)
  near(top(7, 10), 4.15)
  near(top(16.424, 0.94), 6.908)
  near(top(16.582, 5.22), 6.908)
  near(top(18.4, 2.902), 6.813)
  assert.equal(top(18.4, 7), undefined)
})

test('Blackwell House: five upper sashes, staircase, pillars and recessed entry', () => {
  for (const x of [2.15, 4.54, 6.9, 9.3, 11.68]) {
    const p = hit(x, 5.4, -4)
    near(p.d, 0.235)
    assert.ok(p.kind > 9.125)
  }
  near(top(6.9, -1), 4.87)
  near(top(6.9, -3.6), 0.166)
  near(hit(5.43, 2.31, -4).d, -2.23)
  near(hit(6.9, 2.31, -4).d, 0.302)
  assert.equal(top(6.9, -4.66), undefined)
})
