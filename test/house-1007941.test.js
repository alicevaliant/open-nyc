import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007941.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('281 Mulberry Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1007941)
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
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] - spec.fit.grade, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false, side = false) {
  const ray = new Ray(new Vector3(x, y, d), side ? new Vector3(1, 0, 0) : down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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

test('281 Mulberry Street: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Lafayette: two decks and three smaller roof volumes', () => {
  near(top(5, 10), 30.86)
  near(top(25, 10), 34.31)
  near(top(45, 2), 37.95)
  near(top(45, 11), 41.61)
  near(top(45, 24), 44.61)
  assert.equal(top(11, 30), undefined)
})

test('281 Mulberry: broad arches below paired lights and triples; two more storeys south of the seam', () => {
  for (const x of [4.135, 11.33, 18.53, 25.725, 39.6, 46.4, 53.2, 60, 66.8]) {
    assert.ok(hit(x + 0.36, 8.5, -5).kind > 9.125)
    for (const side of [-1, 1]) assert.ok(hit(x + side * 1.66, 15.2, -5).kind > 9.125)
    for (const dx of [-1.89, 0, 1.89]) assert.ok(hit(x + dx + 0.31, 26.5, -5).kind > 9.125)
    if (x > 30) assert.ok(hit(x + 0.18, 34.1, -5).kind > 9.125)
    else if (x > 21) near(hit(x + 0.18, 34.1, -5).d, 6.2)
    else assert.equal(hit(x + 0.18, 34.1, -5), undefined)
  }
  near(hit(32.8, 10.93, -4).d, -1.79)
  for (const d of [4.27, 10.5, 16.74]) assert.ok(hit(-6, 6, d, false, true).kind > 9.125)
})
