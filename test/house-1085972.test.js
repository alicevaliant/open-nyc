import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1085972.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('300 Madison podium: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1085972)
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

test('300 Madison podium: a finite packed mesh within the single-part budget', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const side = new Vector3(), cross = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]]
    side.subVectors(points[index[i + 1]], a)
    cross.subVectors(points[index[i + 2]], a)
    assert.ok(side.cross(cross).lengthSq() > 1e-12)
  }
})

test('300 Madison podium: inset tower remains separate and west notch stays open', () => {
  const tower = [...features(tile.building)].find((f) => f.id === 1611719672)
  assert.equal(select(tower, tower.loadGeometry(), spec.bin), undefined)
  assert.equal(top(36, 67), undefined)
  near(top(15, 67), 42.22)
  near(top(5, 23), 42.22)
  near(top(50, 3), 44.37)
  near(top(44.25, 2.4), 44.67)
})

test('300 Madison podium: 26 narrow lights, four dark bays and two depths of steel', () => {
  for (const [start, end, count, depth] of [[0, 44.25, 26, -0.12], [44.25, span * TILE / 4096, 4, -0.23]]) {
    const pitch = (end - start) / count
    for (let i = 0; i < count; i++) {
      const x = start + pitch * i
      const pane = hit(x + pitch / 2, 36.4, -1)
      near(pane.d, 0)
      assert.ok(pane.kind > 9.125)
      if (i) near(hit(x + 0.036, 36.4, -1).d, depth)
    }
  }
  for (let i = 1; i <= 10; i++) near(hit(9.2, 42.22 - i * 2.36, -1).d, -0.09)
})
