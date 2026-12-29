import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1018279.json' with { type: 'json' }

function build(tile, id) {
  const file = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  const layer = decode(gunzipSync(readFileSync(file))).building
  const f = [...features(layer)].find(f => f.id === id)
  const match = studiesFor(tile.join(','))
  const groups = classifyRings(f.loadGeometry()).filter(g => match(f, g, spec.bin))
  assert.equal(groups.length, 1)
  assert.equal(match(f, groups[0], 0), undefined)
  const batch = new Batch()
  match(f, groups[0], spec.bin)(batch)
  return batch.pack()
}
const { position, index, detail } = build(spec.tile, spec.feature)
const [a, b] = spec.ring
const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + .68, z).applyAxisAngle(new Vector3(0, 1, 0), theta))
}
function hit(x, y, z, dx, dy, dz) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(dx, dy, dz)), point = new Vector3()
  let distance = Infinity, nearest
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, point)) continue
    const d = point.distanceTo(ray.origin)
    if (d < distance) {
      distance = d
      nearest = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return nearest
}
const front = (x, y) => hit(x, y, 4, 0, 0, -1)
const roof = (x, d) => hit(x, 120, -d, 0, -1, 0).y
const near = (v, t) => assert.ok(Math.abs(v - t) < .01, `${v} vs ${t}`)

test('154 Lexington: one pitched shell, empty Illustrated seam duplicate', () => {
  assert.ok(index.length > 0 && index.length <= 36000 && position.every(Number.isFinite))
  assert.equal(build([4825, 6158], 2478642150).index.length, 0)
  near(roof(8.213, 10), 15.352)
  near(roof(2, 10), 11.872)
  near(roof(13, 10), 12.588)
  assert.equal(hit(1, 30, -23, 0, -1, 0), undefined)
})

test('154 Lexington: paired high lights, nave glazing, stone sill and elevated porch', () => {
  for (const x of [7.48, 8.52]) assert.equal(front(x, 10.32).kind, 9.375)
  for (const x of [12.26, 13.20]) assert.equal(front(x, 5.21).kind, 9.375)
  near(front(12.73, 4.38).z, .22)
  near(front(8.4, 3.38).z, .228)
  near(roof(8, -1), 2.04)
  assert.equal(hit(18, 5.18, -3.56, -1, 0, 0).kind, 9.375)
})
