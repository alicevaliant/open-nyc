import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1074157.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Museum of the City of New York: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1074157)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const a = spec.ring[0], b = spec.ring[10], dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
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

test('Museum at Fifth Avenue: opposing gables and tall cross ridge above the low rear terraces', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const x of [7.03, 53.855]) {
    near(top(x, 9.1), 21.52)
    near(top(x - 4, 9.1), 19.39, 0.025)
  }
  near(top(31.15, 22.69), 28.56)
  near(top(13.64, 22.5), 31.76)
  near(top(47.76, 22.5), 31.59)
  near(top(30, 28.25), 25.68)
  near(top(30, 38.25), 9.69)
  near(top(4.1, 39.2), 2.12)
})

test('Courtyard: open gallery mouths, four projecting columns, inset sash and stepped threshold', () => {
  for (const x of [15.57, 45.27]) {
    assert.ok(hit(x, 4.71, -3).d > 12)
    near(hit(x, 5.87, -3).d, 0.19)
    near(top(x, 10.5), 6.63)
  }
  for (const x of [25.5, 28.93, 32.31, 35.72]) {
    near(hit(x, 11.8, -4).d, 12.99, 0.01)
  }
  for (const x of [16.02, 19.38, 22.73, 38.63, 42.04, 45.46]) {
    assert.equal(hit(x + 0.17, 14.04, -4).kind, 9.375)
  }
  for (let i = 0; i < 10; i++) near(top(30.52, -0.37 - i * 0.286), 1.69 - i * 0.169)
  near(top(30.52, 6.1), 1.69)
  near(hit(30.21, 3.5, -3).d, 12.89)
})
