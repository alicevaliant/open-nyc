import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1012280.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry()
const mesh = new Batch()
assert.equal(match(feature, rings, 0), undefined)
match(feature, rings, spec.bin)(mesh)
const { position, index, detail } = mesh.pack()
const [a, b] = [[-740, -7856], [-754, -7755]]
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  vertices.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const point = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]], false, point)) continue
    const distance = ray.origin.distanceTo(point)
    if (distance < nearest) {
      hit = { y: point.y, z: point.z, kind: detail[3 * index[i] + 2] }
      nearest = distance
    }
  }
  return hit
}
const top = (x, d) => probe([x, 160, -d], [0, -1, 0]).y
const front = (x, y) => probe([x, y, 10], [0, 0, -1])
const near = (x, y) => assert.ok(Math.abs(x - y) < 0.002, `${x} vs ${y}`)

test('1012280: bounded mesh, no collapsed faces', () => {
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]]).getArea() > 1e-9)
})

test('1012280: separate terrace and upper roof, eight clear strips around the folds', () => {
  near(top(50, 5), 23.06)
  near(top(22, 13), 46.79)
  for (const y of [2.3, 8.1, 12.1, 16.15, 20.2, 28.6, 33, 37.6])
    assert.equal(front(35.6, y).kind, 9.375, `clear strip at ${y}`)
  assert.equal(front(35.6, 42).kind, 0)
})

test('1012280: the two glass silhouettes register against the oblique photograph', () => {
  const [u, v, h, yaw, pitch, focal] = spec.fit.camera
  const marks = spec.sources[0].controlsPx
  for (const [i, [px, py]] of marks.entries()) {
    const nearest = Math.min(...vertices.filter(p => Math.abs(p.y - (i < 7 ? 24.28 : 48.02)) < 0.001).map(p => {
      const x = p.x - u, d = -p.z - v, y = p.y - h
      const a = x * Math.cos(yaw) + d * Math.sin(yaw), b = d * Math.cos(yaw) - x * Math.sin(yaw)
      const scale = focal / (b * Math.cos(pitch) + y * Math.sin(pitch))
      return Math.hypot(480 + scale * a - px, 360 - scale * (y * Math.cos(pitch) - b * Math.sin(pitch)) - py)
    }))
    assert.ok(nearest < 9, `rim control ${i} missed by ${nearest}`)
  }
})
