import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1033933.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('348 West 87th Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1033933)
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
const top = (x, d) => hit(x, 90, d, true)?.y

test('348 West 87th Street: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Riverside Drive: paired wing terraces and crest heights flank the deep court', () => {
  near(top(8, 1.2), 51.82)
  near(top(8, 2.77), 55.1)
  near(top(3.55, 17.1), 58.55)
  near(top(7.17, 9.16), 80.38)
  near(top(48.57, 9.78), 80.38)
  near(top(26.22, 16.3), 58.55)
  assert.equal(top(26.22, 7.6), undefined)
  assert.equal(top(28, 30), undefined)
})

test('Riverside Drive: glazing turns into the court and stops short of the entrance', () => {
  for (let i = 0; i < 16; i++) {
    const y = i === 0 ? 2.22 : 5.74 + (i - 1) * 3.2
    const front = hit(15.66, y, -2), side = hit(16.57, y, -2)
    assert.ok(front.kind > 9.125 && side.kind > 9.125)
    assert.ok(front.d > 0.13 && side.d > front.d + 0.65)
  }
  const entry = hit(25, 2.12, -2)
  assert.ok(entry.kind > 9.125 && entry.d > 9 && entry.d < 9.6)
  assert.equal(hit(43.26, 8.94, -2).kind, 0)
  assert.ok(hit(48.4, 8.94, -2).kind > 9.125)
})
