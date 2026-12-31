import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024753.json' with { type: 'json' }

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

test('1024753: no collapsed faces in the packed study', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('1024753: recessed door bank, canopy and projecting pier details', () => {
  for (let i=0; i<8; i++) {
    const p=hit(6.22+1.05*i,1.62,5)
    near(p.kind,9.375)
    near(p.d,-0.774)
  }
  near(hit(8,4,5).d,3.525)
  for (const x of [2.2,3.6,15.62,17.15]) near(hit(x,1.8,5).d,0.19)
  near(top(10,2.5),4.35)
  assert.equal(top(10,3.7),undefined)
})

test('1024753: incised east pier, diagonal belt and metal canopy return', () => {
  for (const y of [3.39,3.72,4.05]) {
    near(hit(19.81,y,1).d,0)
    near(hit(19.81,y+0.12,1).d,0.052)
  }
  // The same vertical section crosses a diagonal stone, then its recess.
  near(hit(18.96,4.57,1).d,0.38)
  near(hit(18.96,4.72,1).d,0.29)
  near(hit(18,4,0.22,-1,0,0).distance,0.98)
  near(hit(18,4,0.436,-1,0,0).distance,1.01)
})

test('1024753: curved flutes, pocketed soffit and two runs of tapered balusters', () => {
  for (const x of [1.38,5.14,15.6,19.13]) {
    for (const sign of [-1,1]) {
      near(hit(x+sign*0.03,9,2).d,0.223)
      near(hit(x+sign*0.06,9,2).d,0.27)
    }
  }
  near(hit(19.01,14.69,0.53,0,1,0).y,14.76)
  near(hit(19.24,14.69,0.53,0,1,0).y,14.91)
  for (const l of [2,16.04]) {
    for (let j=0; j<10; j++) {
      const x=l+0.249*(j+0.5)
      near(hit(x,15.5,1).d,0.197)
      near(hit(x,16.02,1).d,0.154)
      near(hit(x+0.11,15.5,1).d,0.02)
    }
  }
})

test('1024753: five divided lights and one dark field beneath the four fluted pilasters', () => {
  for (const x of [3.45,7.02,9.42,11.69,13.98]) {
    const pane=hit(x+0.11,5.35,2)
    near(pane.kind,9.375)
    near(pane.d,-0.21)
    near(hit(x,5.35,2).d,-0.09)
  }
  near(hit(17.44,5.35,2).kind,0)
  for (const x of [1.38,5.14,15.6,19.13]) {
    near(hit(x,9,2).d,0.207)
    near(hit(x,13.41,2).d,0.49)
  }
  near(hit(10,15.18,2).d,0.83)
})

test('1024753: three blind brick fields, keyed corners and paired wreaths', () => {
  for (const [l,r] of [[2.2,4.44],[5.98,14.87],[16.32,18.44]]) {
    const x=(l+r)/2
    const field=hit(x,9,2)
    near(field.d,-0.085)
    near(field.kind,0.125)
    near(hit(x-0.48,7.12,2).d,0.08)
    for (const edge of [l+0.16,r-0.16]) {
      near(hit(edge,7.32,2).d,0.135)
      near(hit(edge,11.75,2).d,0.135)
      near(hit(edge,11.42,2).d,-0.085)
    }
  }
  for (const x of [3.32,17.38]) {
    near(hit(x+0.23,12.7,2).d,0.18)
    for (const d of [-0.46,0.46]) near(hit(x+d,12.7,2).d,0.405)
  }
})

test('1024753: eastward-moving ridge, low east recess, higher rear and low tail', () => {
  near(top(9,-12),17.21,0.12)
  near(top(16,-12),17.13,0.12)
  near(top(21,-4),11.2)
  near(top(11,-26),20.85)
  near(top(5.8,-31.8),27.6)
  for (const x of [14,20.5]) near(top(x,-23),26.35)
  near(top(10,-35),7.35)
})
