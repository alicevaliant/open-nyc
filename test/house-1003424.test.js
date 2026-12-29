import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003424.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Chatham Square Library: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1003424)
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

test('Chatham Square: split roof, low rear corner and compact tank', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
  near(top(4.3, 2), 23.692)
  near(top(4.3, 13), 23.208)
  near(top(5.6, 18), 23.478)
  near(top(12.8, 8), 26.31)
  near(top(13.6, 25), 27.4)
  near(top(3, 24), 6.81)
  near(top(2.35, 19.11), 33.99)
  assert.equal(top(10, 28), undefined)
})

test('Chatham Square: three recessed fanlights, six projecting shafts and five upper bays', () => {
  for (const x of [2.94, 7.42, 11.82]) {
    const pane = hit(x + 0.23, 7.41, -2)
    near(pane.d, x > 10 ? 0.59 : 0.24)
    near(pane.kind, 9.375)
    near(hit(x, 8.85, -2).d, 0)
  }
  for (const x of [1.86, 4.06, 6.23, 8.47, 10.66, 12.9]) near(hit(x, 14, -2).d, -0.542, 0.01)
  for (const x of [2.96, 5.14, 7.35, 9.57, 11.78]) {
    for (const y of [13.22, 18.33]) near(hit(x + 0.22, y, -2).kind, 9.375)
  }
  assert.equal(top(7.26, -0.9), undefined)
})
