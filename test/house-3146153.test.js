import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3146153.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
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
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
assert.ok(index.length <= 36000)
assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
const top = (x, d) => hit(x, 110, d, 0, -1, 0)?.y

test('Shore Road: the high entrance and shoulders fall away to the low court and rear', () => {
  near(top(19, -4), 10.59)
  near(top(46, -4), 14.75)
  near(top(56, -4), 10.44)
  near(top(32, -14), 14.18)
  near(top(10, -44), 13.66)
  near(top(32, -44), 3.13)
  near(top(53, -44), 13.66)
  near(top(19, -74), 3.64)
  near(top(5, -22), 19.2)
})

test('Shore Road: deep curtain wall behind the brick plane; projecting metal marquee', () => {
  const pier = hit(42, 7.6, 6)
  const light = hit(45.6, 7.6, 6)
  const canopy = hit(45.6, 2.94, 6)
  near(light.kind, 9.375)
  near(light.d, 1.03, 0.04)
  assert.ok(pier.d - light.d > 1 && canopy.d > pier.d)
  near(hit(37, 8, 6).kind, 9.375)
})
