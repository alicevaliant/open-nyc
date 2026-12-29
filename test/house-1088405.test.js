import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1088405.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const select = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature &&
  f.loadGeometry().some((r) => select(f, [r], spec.bin)))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('15 Thompson Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1088405)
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

function hit(x, y, d, down = false, end = false) {
  const ray = new Ray(new Vector3(x, y, d), end ? new Vector3(-1, 0, 0) : down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 100, d, true)?.y

test('Thompson: open crown frame stands above a roof deck, not a full extruded lot', () => {
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
  near(top(30, 4), 65.72)
  near(top(33.96, 7.11), 75.3)
  near(top(9, 4), 74)
  near(top(14, 5), 82.8)
  near(top(30, 17), 9.57)
  near(top(38, 7), 2.73)
  near(top(2, 2), 5.1)
  near(hit(40, 70, 4.19, false, true).x, 34.47)
  assert.ok(hit(40, 70, 8, false, true).x < 25)
})

test('Thompson: paired faces with fourteen full ribbons, clerestory and recessed curving base', () => {
  for (let i = 0; i < 14; i++) {
    const y = 19.2 + 3.35 * i
    near(hit(30.43, y, -3).kind, 9.375)
    near(hit(40, y, 4.51, false, true).kind, 9.375)
    near(hit(30.43, y + 2.23, -3).d, 0.082)
  }
  near(hit(30.43, 65.6, -3).kind, 9.375)
  near(hit(20.12, 10, -3).d, 2.103, 0.012)
  near(hit(28.91, 10, -3).d, 1.184, 0.012)
  near(hit(28.91, 17, -3).d, 0.16)
})
