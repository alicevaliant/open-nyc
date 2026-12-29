import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035778.json' with { type: 'json' }

const tile = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const buildings = [...features(decode(gunzipSync(readFileSync(tile))).building)]
const tower = buildings.find(f => f.id === 1484570732)
const podium = buildings.find(f => f.id === 2653453932)
const match = studiesFor(spec.tile.join(','))
const batch = new Batch()
match(tower, tower.loadGeometry(), 1035778)(batch)
const { position, detail, index } = batch.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = Array.from({ length: position.length / 3 }, (_, i) => new Vector3(
  position[3 * i] - a[0] * TILE / 4096,
  position[3 * i + 1] + 0.68,
  position[3 * i + 2] - a[1] * TILE / 4096,
).applyAxisAngle(new Vector3(0, 1, 0), angle))

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction).normalize())
  const p = new Vector3()
  let result
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (!result || distance < result.distance) result = { distance, kind: detail[3 * index[i] + 2], y: p.y, z: p.z }
  }
  return result
}

test('590 Madison: seat only the tower on the unchanged generated podium', () => {
  assert.equal(match(podium, podium.loadGeometry(), 1035778), undefined)
  assert.equal(match(tower, tower.loadGeometry(), 0), undefined)
  assert.equal(Math.min(...position.filter((_, i) => i % 3 === 1)), podium.properties.render_height)
  assert.ok(index.length < 36000)
  assert.ok(position.every(Number.isFinite))
  const roof = (x, z) => hit([x, 200, z], [0, -1, 0]).y
  assert.ok(Math.abs(roof(-10, -24) - 184) < 0.002)
  assert.ok(Math.abs(roof(-10, -41) - 178.3) < 0.002)
  assert.ok(Math.abs(roof(6, -0.1) - 183.8) < 0.002)
})

test('590 Madison: dark grille, two major seams and aligned vision strips around the 45° corner', () => {
  const front = (x, y) => hit([x, y, 1], [0, 0, -1])
  assert.ok(front(4, 24).z > 0.02)
  assert.ok(front(3.25, 29).z > 0.1)
  assert.ok(front(9.75, 29).z > 0.1)
  for (const sill of [28.18, 40.45, 73.17]) {
    assert.equal(front(6.75, sill + 0.5).kind, 9.375)
    assert.equal(front(6.75, sill - 0.5).kind, 0)
    assert.equal(hit([-4, sill + 0.5, -2], [1, 0, -1]).kind, 9.375)
  }
})
