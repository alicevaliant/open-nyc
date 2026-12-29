import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1033646.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Advent Lutheran Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1033646)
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

test('Advent Lutheran Church: finite nondegenerate packed geometry', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i/3}`)
  }
})

test('Advent: measured nave, transept and aisle steps', () => {
  near(top(1, 4), 15.45, 0.02)
  near(top(5.8, 7), 19.21)
  near(top(11.4, 15), 14.08)
  near(top(14, 3), 14.09, 0.02)
  near(top(14, 13), 8.224)
  near(top(14, 26), 12.45)
  near(top(1, 29.2), 20.17)
  assert.equal(top(1, 30.25), undefined)
})

test('Advent: Gothic opening, mullions, paired high piers and small aisle light', () => {
  for (const x of [4.15, 5.81, 7.48]) {
    const p = hit(x, 9.282, -2)
    near(p.kind, 9.375)
    assert.ok(p.d > 0.34)
  }
  near(hit(4.99, 12.12, -2).d, 0.019)
  near(hit(5.831, 15.53, -2).kind, 9.375)
  near(hit(13.68, 9.49, -2).kind, 9.375)
  near(hit(10.68, 9.47, -2).d, -0.402, 0.014)
  near(top(0.72, 0.31), 18.34)
  near(top(10.68, 0.31), 18.48)
  near(top(5.84, 0.008), 21.143)
})

test('Advent: recessed portal and six Broadway treads', () => {
  near(hit(5.561, 1.53, -2).d, 0.187)
  for (let i=0; i<6; i++) near(top(5.27, -0.21 - i * 0.277), 1.06 - i * 0.176)
  assert.equal(top(5.27, -1.73), undefined)
})
