import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1035792.js'
import spec from '../surveys/1035792.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('727 Fifth matches only the outer 40 m part', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const parts = classifyRings(feature.loadGeometry())
  assert.equal(parts.filter((part) => match(feature, part, spec.bin)).length, 1)
  assert.equal(parts.filter((part) => match(feature, part, 0)).length, 0)
  const rear = [...features(tile.building)].find((f) => f.id === 2911419672)
  assert.equal(rear.properties.render_height, 54)
  for (const part of classifyRings(rear.loadGeometry())) assert.equal(match(rear, part, spec.bin), undefined)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.68, (dz * x - dx * z) / len))
}

test('bounded mesh with no collapsed triangles after packing', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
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
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

const center = len * TILE / 8192

test('four steps of stone, fixed light, fluted rail, angled leaves and soffit', () => {
  for (const [dx, d] of [[2.13,-.056],[1.94,-.007],[1.82,.218],[1.74,.413],[1.65,.555]]) {
    near(hit(center+dx,4.71,-1).d,d)
  }
  const pane = hit(center,4,-1)
  near(pane.d,.807)
  assert.equal(pane.kind,9.375)
  near(hit(center,2.497,-1).d,.349)
  near(hit(center,1,-1).d,.815)
  near(hit(center+.335,1.4,-1).d,1.1635)
  near(hit(center,1,.75,0,1,0).y,2.382)
})

test('scan levels on the exposed apron; independent E 57th shop keeps its support', () => {
  near(top(5,1),37.88)
  near(top(5,.12),39.01)
  // The side sign centre projects to x = -0.075 at depth 5.49, on the
  // original slanted edge. Sample either side of it, below the scan lip.
  for (const d of [2,5.49,8.9]) {
    const side = hit(-2,2.5,d,1,0,0)
    near(side.distance,2-.52*d/37.06)
    assert.equal(Math.floor(side.kind),1)
  }
})
