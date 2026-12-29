import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083200.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Good Shepherd: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1083200)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a] = spec.ring, dx = -31, dz = 46, span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 1.96, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false, across = false) {
  const ray = new Ray(new Vector3(x, y, d), across ? new Vector3(-1, 0, 0) : down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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

test('Good Shepherd: finite nondegenerate mesh within the chapel envelope', () => {
  assert.ok(index.length <= 3 * 12000)
  for (const {x, y, z} of points) assert.ok(x > -3.8 && x < 11.6 && y > -1.2 && y < 26.51 && z > -1.9 && z < 40.6)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Good Shepherd: distinct tower and flèche above the ridge and rising annex', () => {
  near(top(-1.41, 34.11), 26.5)
  near(top(4.83, 19.97), 20.68)
  near(top(4.84, 12), 15.76)
  near(top(4.84, 28), 15.76)
  for (const d of [2.55, 5.41]) near(top(4.69, d), 3.6 + d * 0.566)
  assert.equal(top(10.1, 38), undefined)
})

test('Good Shepherd: two recessed porches with stairs and three ascending lancets', () => {
  for (const x of [1.54, 7.5]) {
    near(hit(x, 1.3, -2).d, 1.34)
    near(top(x, 0.12), 6.596)
    near(top(x, -0.76), 0.24)
    near(top(x, -1.15), 0.12)
  }
  for (const [d, y] of [[3.23, 2.35], [4.86, 3.17], [6.48, 3.97]]) {
    const p = hit(12, y + 0.25, d + 0.08, false, true)
    near(p.distance, 2.808)
    assert.equal(p.kind, 9.25)
  }
})
