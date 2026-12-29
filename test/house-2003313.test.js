import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2003313.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Ogden Avenue: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 2003313)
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
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.73, (dz * x - dx * z) / span))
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
test('Ogden Avenue: bounded and non-degenerate packed mesh', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Ogden Avenue: six upper windows, iron balcony and stepped crown', () => {
  for (const x of [1.86, 4.99, 6.72, 8.34, 10.03, 13.05]) {
    const glass = hit(x, 7.47, -2)
    assert.ok(glass.kind > 9.125)
    near(glass.d, 0.131)
  }
  near(hit(1.86, 7.02, -2).d, -0.346)
  near(hit(5.85, 23.5, -2).d, -0.306)
  near(hit(6.72, 22.96, -2).d, -0.067)
  near(hit(6.72, 23.33, -2).d, 13.1)
  assert.ok(hit(30, 10.51, -2).kind > 9.125)
})

test('Ogden Avenue: retain ground wall role and original bay order', () => {
  const base = hit(8.8, 1.66, -1)
  near(base.d, 0)
  assert.equal(base.kind, 1.481964111328125)
  const start = points.findIndex(p => Math.abs(p.x - 14.384) < 0.002 && p.y < 0 && Math.abs(p.z) < 0.002)
  assert.ok(start > 0)
  assert.equal(detail[start * 3], -2.5)
  assert.equal(detail[(start + 1) * 3], 2.5)
})

test('Ogden Avenue: low main deck, four higher blocks, courtyard cuts left open', () => {
  const top = (x, d) => hit(x, 32, d, true)?.y
  near(top(1, 5), 22.2)
  near(top(30, 8), 22.2)
  near(top(8, 14.2), 25.75)
  near(top(30, 14.2), 25.77)
  near(top(4, 11.9), 25.17)
  near(top(35, 12), 24.97)
  assert.equal(top(19, 5), undefined)
  assert.equal(top(41, 6), undefined)
  assert.equal(top(9, 38), undefined)
})
