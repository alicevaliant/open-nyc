import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE, unlisted } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3337157.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6163.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3337157))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 3337157 + 1), undefined)
match(feature, rings, 3337157)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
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
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('3337157: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('356 42nd: belfry, cornice, needle and nave ridge', () => {
  near(top(3.8,3.8),53.74)
  near(top(0,0),34.95)
  near(top(4.2,24),19.8)
  near(top(15,44.17),17.74)
  near(top(14,62),8.08)
  near(top(-4,62),4.6)
  near(hit(3.7,30.6,-1).d,0.44)
  near(hit(3.7,34.7,-1).d,-0.43)
  near(hit(3.8,42.2,-1).d,1.31)
})

// Check the photographed face as well as the avenue face. At the arch
// centre, the first hit must lie inside the masonry, not on a flat panel.
test('3337157: northeast arch depth and camera targeting', () => {
  const [, [x1,z1], [x2,z2]] = spec.ring
  const dx = x2 - x1, dz = z2 - z1
  const w = (u * dx + v * dz) * TILE / 4096
  const d = (v * dx - u * dz) * TILE / 4096
  const len = Math.hypot(w, d)
  const e = length * TILE / 4096
  const face = y => hit(e + w/2 + d/len, y, d/2 - w/len, -d/len, 0, w/len)
  near(face(30).distance, 1.44)
  near(face(33).distance, 1)

  const stop = unlisted.find(s => s.walk === 'bin-3337157')
  const { yaw, pitch, deck } = stop.streetView
  const towerX = x0 * TILE / 4096 + 3.8 * (u + v)
  const towerZ = z0 * TILE / 4096 + 3.8 * (v - u)
  const range = Math.hypot(towerX - stop.x, towerZ - stop.z)
  assert.ok(Math.abs(stop.x + range * Math.sin(yaw) - towerX) < 0.1)
  assert.ok(Math.abs(stop.z - range * Math.cos(yaw) - towerZ) < 0.1)
  assert.ok(deck + 1.68 - range * Math.tan(pitch) < feature.properties.render_height - 0.68)
})
