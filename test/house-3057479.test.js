import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3057479.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3057479))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3057479)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

const width = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096

test('80 Hanson Place: measured deck, stepped upstand and inset South Portland glass', () => {
  assert.equal(feature.properties.render_height, 27)
  assert.equal(feature.properties.render_min_height, 0)
  assert.ok(!feature.properties.hide_3d)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite) && index.length < 36000)
  near(top(width - 6, 3).y, 26.18)
  near(top(width - 16, 6).y, 29.06)
  near(top(width - 16, 10).y, 31.05)
  for (const d of [1.6, 4.83]) {
    const p = front(width - d, 1.6)
    assert.ok(p.kind > 9.125)
    near(p.z, -0.19)
  }
  near(front(width - 3.366, 2.44).z, 0.082)
  near(front(width - 3.5, 0.66).z, 0.13)
  near(front(width - 7.52, 1.6).z, -0.135)
})

test('east wall projects onto the two openings and second blind arch in the 2008 view', () => {
  // Wall-plane only: trim projection and recess depth are estimates.
  for (const [d, h, u, v] of spec.sources[0].controls) {
    const p = points.find(p => Math.abs(p.x - (width - d)) < 0.001 && Math.abs(p.y - h) < 0.001)
    assert.ok(p)
    const ray = new Vector3(p.x - width - 2.364294, p.y - 1.496917, 3.488961)
    ray.applyAxisAngle(new Vector3(0, 1, 0), 0.930415)
    ray.applyAxisAngle(new Vector3(0, 0, 1), 0.011599)
    assert.ok(Math.hypot(480 + 974.278 * ray.x / ray.z - u, 360 - 974.278 * ray.y / ray.z - v) < 7)
  }
})
