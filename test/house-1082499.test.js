import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082499.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Saint Brigid Catholic Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1082499)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const a = spec.ring[0], b = spec.ring[5], dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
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

test('Avenue B towers enclose a pitched nave above the low L-shaped return', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  near(top(10.99, 17), 21.58, 0.07)
  near(top(3, 17), 14.68, 0.10)
  near(top(18, 17), 15.69, 0.13)
  near(top(2, 2), 20.89)
  near(top(19.6, 2), 20.89)
  near(top(24.5, 20), 5.68)
  near(top(26, 28), 5.68)
  assert.equal(top(26, 20), undefined)
})

test('Three stepped portals, five-light center, smaller lancets and pinnacle silhouette', () => {
  for (const x of [6.56, 11.1, 15.66]) {
    near(hit(x + 0.26, 2.04, -4).d, 1.739)
    assert.equal(hit(x + 0.15, 12.05, -4).kind, 9.375)
  }
  assert.equal(hit(11.1, 16.92, -4).kind, 9.375)
  assert.equal(hit(15.66, 16.92, -4).kind, 0)
  for (let i = 0; i < 9; i++) near(top(10, 0.36 - 0.306 * i), 1.56 * (1 - i / 9))
  near(top(0.22, 0.22), 24.97)
  near(top(11.1, 2.19), 25.02)
})
