import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1077403.json' with { type: 'json' }

function part(tile, id) {
  const file = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  const layer = decode(gunzipSync(readFileSync(file))).building
  const feature = [...features(layer)].find(f => f.id === id)
  const match = studiesFor(tile.join(','))
  const matches = []
  for (const rings of classifyRings(feature.loadGeometry())) {
    assert.equal(match(feature, rings, 0), undefined)
    const draw = match(feature, rings, spec.bin)
    if (draw) matches.push(draw)
  }
  assert.equal(matches.length, 1)
  return matches[0]
}

const batch = new Batch()
part(spec.tile, spec.feature)(batch)
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const yaw = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3(position[i] - a[0] * TILE / 4096, position[i + 1] + 0.68, position[i + 2] - a[1] * TILE / 4096)
  points.push(p.applyAxisAngle(new Vector3(0, 1, 0), yaw))
}
const tris = []
for (let i = 0; i < index.length; i += 3) {
  tris.push(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]))
}

function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let hit
  tris.forEach(({ a, b, c }, i) => {
    if (!ray.intersectTriangle(a, b, c, false, p)) return
    const dist = p.distanceTo(ray.origin)
    if (!hit || dist < hit.dist) hit = { dist, p: p.clone(), kind: detail[index[i * 3] * 3 + 2] }
  })
  assert.ok(hit)
  return hit
}
const top = (x, d) => cast([x, 55, -d], [0, -1, 0]).p.y
const front = (x, y) => cast([x, y, 4], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1077403: exact dispatched part stays within mesh budget', () => {
  assert.ok(tris.length < 12000)
  assert.ok(tris.every(t => t.getArea() > 1e-9))
})

test('Gold Street: arches, lintel, jambs and door carved into the recessed plane', () => {
  near(front(7.48, 4.1).p.z, 0.06)
  near(front(12.55, 1.2).p.z, -0.28)
  near(front(16.83, 3.04).p.z, -0.31)
  near(front(16.83, 3.04).kind, 9.375)
  near(front(18, 5.53).p.z, 0.23)
  // Packed outer voussoir tips, compared with marked pixels on the cropped facade.
  spec.sources[0].archCrownsPx.forEach(([u, v], i) => {
    const tip = points.find(p => Math.abs(p.z - 0.11) < 0.001 &&
      Math.abs(p.x - spec.fit.axes[i + 1]) < 0.001 && p.y > 7.45 && p.y < 8)
    assert.ok(tip)
    const { x, y } = tip
    const w = 1 - 0.0234224 * x + 0.0063214 * y
    const px = (27.4115 * x + 4.42588 * y - 121.171) / w
    const py = (-13.4036 * x - 41.4481 * y + 639.923) / w
    assert.ok(Math.hypot(px - u, py - v) < 6.1)
  })
})

test('Gold Street: lower wing and distinct roof projection, leaving mapped upper parts alone', () => {
  near(top(7.5, 1.2), 42.4)
  near(top(7.5, 4.4), 35.94)
  near(top(40, 0.7), 28.95)
  near(top(16, 10), 33.68)
  for (const [x, d] of [[42, 6], [27, 8], [33, 10]]) near(top(x, d), 33.68)
  const layer = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url)))).building
  const match = studiesFor('4823,6160')
  for (const id of [3758909892, 3758909902, 3758909912]) {
    const feature = [...features(layer)].find(f => f.id === id)
    assert.equal(feature.properties.render_min_height, 33)
    assert.equal(match(feature, feature.loadGeometry(), spec.bin), undefined)
  }
})
