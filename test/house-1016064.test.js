import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1016064.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('5 Union Square West: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1016064)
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
test('5 Union Square West: bounded and non-degenerate packed mesh', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('5 Union Square West: roof pitches reverse twice behind the raised strip', () => {
  const roof = (x, d) => hit(x, 50, d, true).y
  near(roof(4, 6), 38.48)
  near(roof(11, 12), 41.58)
  near(roof(17, 32), 37.47)
  near(roof(20, 43.7), 38.016)
  near(roof(20, 50), 37.747)
})

test('5 Union Square West: street wall keeps the original material, orientation and bay count', () => {
  const base = hit(11, 2, -2)
  near(base.d, 0)
  assert.equal(base.kind, 1.144378662109375)
  const i = points.findIndex((p, j) => Math.abs(p.x) < 0.001 && p.y < 0 && Math.abs(p.z) < 0.001 && detail[j * 3] === 4)
  assert.ok(i > 0)
  assert.equal(detail[(i - 1) * 3], -4)
})

test('5 Union Square West: paired sashes, broad arch, narrower outer head and fire stair', () => {
  for (const x of [2.35, 6.69, 11.02, 15.34, 20.43]) {
    for (const dir of [-1, 1]) {
      const glass = hit(x + dir * 0.7, 8.17, -2)
      assert.ok(glass.kind > 9.125)
      near(glass.d, 0.128)
    }
  }
  near(hit(7.08, 31, -2).d, 0.126)
  near(hit(19.59, 31, -2).d, 0.126)
  near(hit(12.9, 24.06, -2).d, -1.24)
  near(hit(8, 38.63, -2).d, -0.93)
})
