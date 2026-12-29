import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087907.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail, tint } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = spec.ring
const w = Math.hypot(bx - ox, bz - oz), u = (bx - ox) / w, v = (bz - oz) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) {
      const color = (tint[3 * a] << 16) | (tint[3 * a + 1] << 8) | tint[3 * a + 2]
      best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance, color }
    }
  }
  return best
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('1087907: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('front terrace, upper deck, twin flues and rear apron are separately resolved', () => {
  near(top(3, -0.51), 27.16)
  near(top(3, -2.5), 26.1)
  near(top(3, -5.2), 37.74)
  near(top(4, -8.5), 36.9)
  for (const x of [1.27, 1.74]) near(top(x, -8.59), 41.39)
  near(top(1.5, -9.6), 40.13)
  near(top(3, -13.2), 4.8, 0.2)
})

test('seven dark ribbons, three upper ribbons, recessed grade and projecting canopy', () => {
  for (let i = 0; i < 7; i++) {
    const y = 5 + 3.16 * i
    near(hit(3, y, 5).kind, 9.375)
    near(hit(3, y, 5).d, -0.165)
    near(hit(3, y + 1.74, 5).d, 0)
  }
  for (let i = 0; i < 3; i++) {
    const pane = hit(3, 28.1 + 3.23 * i, 5)
    near(pane.kind, 9.375)
    near(pane.d, -5.065)
  }
  near(hit(4, 2, 5).d, -0.75)
  near(top(4, 0.7), 3.51)
  assert.equal(top(4, 2), undefined)
})

test('white siding steps down on the west return above the low west neighbors', () => {
  const fromWest = (y, z) => hit(-4, y, z, 1, 0, 0)
  assert.equal(fromWest(25, -5.32).color, 0x242935)
  assert.equal(fromWest(25, -6.52).color, 0xd7e0df)
  assert.equal(fromWest(22.8, -9.29).color, 0x242935)
  assert.equal(fromWest(29.81, -7.16).color, 0xd7e0df)
})
