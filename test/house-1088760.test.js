import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1088760.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1088760))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1088760)(m)
const { position, index, detail } = m.pack()
const points = inwardPoints(position, spec.ring)

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, y: p.y, depth: p.z, kind }))
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 110, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1088760: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -0.85)
  assertTriangleAreas(points, index, 1e-9)
})

test('1088760: retain the original shop planes on 43rd and 44th', () => {
  for (const x of [33.2, 36.28, 39.4, 80.63, 83.02, 85.41]) {
    near(front(x, 1.2).depth, 0)
    near(front(x, 3.3).depth, 0)
  }
  near(hit([92.49, 1.2, 65], [0, 0, -1]).depth, 59.398)
})

test('1088760: stepped rear, long ridge, west louvres and lantern over the dormers', () => {
  for (const [x, d, h] of [[35, 3, 52.08], [90, 12, 24.65], [30, 24.8, 37.06],
    [30, 26, 24.41], [30, 29, 9.94], [12, 17, 74.71], [3, 14, 77.24],
    [30, 14.05, 74.95], [52.8, 11.97, 99.69], [70, 51, 52.08]]) near(top(x, d).y, h)
  const west = d => hit([-4, 74, d], [1, 0, 0])
  for (const d of [12.19, 14.1, 15.92]) near(west(d).x, -0.048)
  const north = (x, y) => hit([x, y, 30], [0, 0, -1])
  for (const x of [6.75, 8.42, 10.09, 24.7, 26.5]) near(north(x, 63).depth, 20.83)
  near(north(25.6, 57.9).depth, 20.83)
  near(north(25.6, 63).depth, 20.75)
})

test('1088760: oblique west cap, lantern and north wing align in the reference crop', () => {
  const yaw = -0.404575, tilt = 0.441917
  const residuals = spec.sources[0].marks.map(([x, depth, h, u, v]) => {
    const dx = x + 116.718, dz = depth - 75.347
    const along = dx * Math.cos(yaw) + dz * Math.sin(yaw)
    const across = dx * Math.sin(yaw) - dz * Math.cos(yaw)
    const scale = 3582.7 / ((h - 1.68) * Math.sin(tilt) + along * Math.cos(tilt))
    const px = 480 + scale * across
    const py = 407 + scale * (along * Math.sin(tilt) - (h - 1.68) * Math.cos(tilt))
    return Math.hypot(px - u, py - v)
  }).sort((a, b) => a - b)
  assert.ok(residuals.at(-1) < 13)
  assert.ok(residuals[Math.floor(residuals.length / 2)] < 4)
})
