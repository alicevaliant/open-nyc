import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082079.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('1745 First Avenue: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1082079)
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

test('1745 First Avenue: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('First Avenue: low front roof steps up behind the parapet; high rear block slopes back', () => {
  near(top(6, 0.05), 9.52 * 10.66 / 9.555)
  near(top(6, 4), 9.1282)
  near(top(6, 12), 8.7586)
  near(top(6, 13), 17.6842)
  near(top(6, 29), 16.9034)
  near(top(2, 26), 21.61)
  assert.equal(top(6, 31), undefined)
})

test('First Avenue: eight upper sashes, four lower lights and three separate canopies', () => {
  for (const x of [0.825, 2.29, 3.64, 5.88, 8.17, 10.2, 11.7, 13.43]) {
    const p = hit(x, 6.12, -3)
    assert.ok(p.kind > 9.125)
    near(p.d, 0.105)
  }
  for (const x of [8.6, 9.7, 10.8, 11.9]) near(hit(x, 1.6, -3).d, 0.17)
  near(hit(2.4, 2, -3).d, 0.19)
  near(top(0.8, -1), 2.65 * 10.66 / 9.555)
  near(top(6, -2.39), 3.694 * 10.66 / 9.555)
  near(top(13.4, -1), 2.718 * 10.66 / 9.555)
  assert.equal(top(11, -1), undefined)
})
