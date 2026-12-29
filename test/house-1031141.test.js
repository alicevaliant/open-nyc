import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1031141.json' with { type: 'json' }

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

test('West 81st: three separately pitched crowns, finials and stepped south shoulders', () => {
  for (const [x, z, apex, pitch] of [[9.56, -9.59, 90.1, 0.874],
    [48.23, -9.41, 89.99, 0.841], [48.19, -52.3, 90.04, 0.869]]) {
    near(top(x, z), 92.59)
    near(top(x - 3, z), apex - 3 * pitch)
  }
  near(top(25, -0.5), 44.3)
  near(top(25, -0.7), 58.06)
  near(top(25, -3), 57.7)
  near(top(25, -5.1), 64.5)
  near(top(25, -6.7), 68)
  near(top(25, -7), 72.26)
  near(top(25, -11), 71.94)
  assert.equal(top(24, -31), undefined)
})

test('West 81st: central upper glazing behind the outer triplets', () => {
  near(hit(45.3, 48, 5).kind, 9.375)
  const mid = hit(31.31, 48, 5)
  near(mid.kind, 9.375)
  near(mid.d, -1.312)
  near(hit(45.3, 48, 5).d, 0.048)
})
