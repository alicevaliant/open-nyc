import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001025.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001025)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 200, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001025 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('14 Wall: terrace, intermediate ledge and roof stay distinct from the taller map part', () => {
  near(top(9, 3).y, 69.77)
  near(top(9, 7).y, 97.6)
  near(top(9, 12).y, 110.58)
  near(top(32, 38).y, 110.58)
  assert.ok(points.every(p => p.y < 111))
})

test('Wall return: recessed strips, tight pier rhythm and projecting lower order', () => {
  near(front(21.1, 32.1).z, -0.33)
  near(front(21.1, 32.1).kind, 9.375)
  near(front(22.05, 32.1).z, 0)
  near(front(22.05, 26.43).z, 1.71)
})

test('Nassau: broad piers split the pairs and the lower order projects', () => {
  const [a, b, c] = spec.ring
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
  const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - angle
  const u = Math.cos(t), v = Math.sin(t)
  const sample = (x, y) => {
    const hit = probe([w + x * u - 3 * v, y, x * v + 3 * u], [v, 0, -u])
    return (w - hit.x) * v + hit.z * u
  }
  near(sample(3.7, 36), -0.33)
  near(sample(5.7, 36), -0.33)
  near(sample(7.4, 36), 0.29)
  near(sample(7.4, 20.1), 1.66)
})
