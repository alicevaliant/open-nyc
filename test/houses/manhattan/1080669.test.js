import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1080669.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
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
  assertTriangleAreas(points, index, 1e-9, 'triangle')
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

test('1080669: south sash steps at its rail and the projecting sill has a soffit', () => {
  const x = 26.83, y = 44.85
  for (const [height, depth] of [[y+0.26,-2.615],[y-0.26,-2.59]]) {
    const pane = hit(x,height,0)
    near(pane.kind,9.375)
    near(pane.d,depth)
  }
  near(hit(x,y,0).d,-2.57)
  near(hit(x,y-0.3,-2.58,0,1,0).y,y-0.04)
  near(hit(x,y-1,-2.41,0,1,0).y,y-0.82)
})

test('1080669: projecting cases change sides across the two central pairs', () => {
  // Below each marked unit the shell projects beyond the sill. Its mate stays clear.
  for (const [y,unit,clear] of [[52.65,19.8,18.9],[50.05,18.9,19.8],
                              [44.85,22.82,23.72],[42.25,23.72,22.82]]) {
    near(hit(unit,y-0.5,0).d,-2.12)
    near(hit(unit,y-1,-2.25,0,1,0).y,y-0.74)
    near(hit(clear,y-0.5,0).kind,9.375)
  }
  near(hit(29.08,44.35,0).d,-2.12)
  near(hit(29.08,41.75,0).kind,9.375)
})
