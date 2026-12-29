import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1080669.json' with { type: 'json' }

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

test('1080669: no collapsed faces in the packed study', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('1080669: measured shoulder, setback, rear step and rooftop frame', () => {
  for (const x of [4,37]) near(top(x,-6),22.42)
  near(top(16,-1.4),22.42)
  near(top(16,-5),53.6)
  near(top(18,-29),45.9)
  near(top(22,-18),59.16)
  near(top(22,-12),65.32)
  near(top(13,3.7),3.11)
  assert.equal(top(13,4.3),undefined)
})

test('1080669: double center lights, solid piers and sills on the receding upper plane', () => {
  for (let i=0; i<12; i++) {
    const y=52.65-2.6*i
    for (const x of [13.65,15.92,18.96,19.75,22.85,23.65,26.83,29.08]) {
      const pane=hit(x,y+0.26,0)
      near(pane.kind,9.375)
      near(pane.d,-2.615)
    }
    near(hit(19.35,y+0.26,0).d,-2.55)
    near(hit(19.35,y-0.78,0).d,-2.365)
    near(hit(21.3,y,0).d,-2.45)
  }
})
