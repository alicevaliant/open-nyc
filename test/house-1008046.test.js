import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008046.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Saint Anthony of Padua Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1008046)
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

test('Saint Anthony of Padua Church: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Sullivan: two lower aisle slopes, gabled nave, hipped rear and separate high corner', () => {
  near(top(2, 18), 15.08, 0.05)
  near(top(20, 18), 15.2, 0.05)
  near(top(11.15, 18.4), 29, 0.01)
  near(top(11.56, 40.325), 26.38, 0.02)
  near(top(2, 44), 23.85)
  assert.equal(top(11, 49), undefined)
  near(top(11.07, -1.11), 32.21)
  near(top(0.18, -0.07), 22.42)
  near(top(21.55, -0.07), 22.42)
})

test('St Anthony: radial tracery, sheltered doors, stairs and both sets of Houston lights', () => {
  const x = 11.07
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, gap = a + Math.PI / 16
    assert.ok(hit(x + 2 * Math.cos(gap), 17.57 + 2 * Math.sin(gap), -5).kind > 9.125)
    assert.equal(hit(x + 2 * Math.cos(a), 17.57 + 2 * Math.sin(a), -5).kind, 0)
  }
  for (const offset of [-4.04, 0, 4.04]) {
    near(hit(x + offset + 0.18, 3, -5).d, offset ? -0.49 : -1.14)
  }
  for (let i = 0; i < 8; i++) near(hit(x, 2, -1.25 - i * 0.238, true).y, 1.36 - i * 0.17)
  assert.equal(top(x, -3.5), undefined)
  for (let i = 0; i < 7; i++) {
    const d = 4.15 + i * 4.72
    for (const y of [8.7, 18.1]) assert.ok(hit(-3, y, d, false, true).kind > 9.125)
  }
})
