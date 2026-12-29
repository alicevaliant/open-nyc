import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015530.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('19 West 21st Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1015530)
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
const top = (x, d) => hit(x, 62, d, true)?.y
const front = (x, y) => hit(x, y, -2)

test('19 West 21st: finite, nondegenerate mesh within the single study budget', () => {
  assert.ok(index.length <= 3 * 12000 && position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('19 West 21st: high shoulders, shallow valley and elevated rear cluster', () => {
  for (const x of [2.69, 29.31]) near(top(x, 2.6), 49.84)
  near(top(22, 1), 46.877)
  near(top(22, 14.6), 46.41)
  near(top(22, 25), 46.798)
  near(top(30, 23), 50.56)
  near(top(8.33, 23.42), 56.96)
})

test('19 West 21st: three projecting bays under recessed lights, paired portals and clear shop slot', () => {
  for (const x of [8.145, 16, 23.855]) {
    near(front(x, 7.1).d, -0.29)
    near(front(x, 10.6).d, 0.37)
    near(front(x, 12.66).d, -0.22)
    assert.ok(front(x, 10.6).kind > 9.125)
  }
  for (const x of [2.33, 29.67]) {
    near(front(x, 1.7).d, 0.45)
    near(front(x, 5.05).d, -0.51)
  }
  for (const x of [11.78, 12.5, 15.5, 18.4, 19.29])
    for (const y of [0.47, 2.5, 4.28]) assert.ok(front(x, y).d >= 0)
})
