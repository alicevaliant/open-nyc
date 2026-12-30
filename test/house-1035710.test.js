import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1035710.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1035710))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1035710)(m)
const { position, index, detail } = m.pack()
const points = inwardPoints(position, spec.ring)

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, y: p.y, depth: p.z, kind }))
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 110, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('1035710: packed relief stays on its lot and within the detail budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const p of points) if (p.y < 2) assert.ok(p.z > -0.85)
  assertTriangleAreas(points, index, 1e-9)
})

test('1035710: the T slot cuts into the mask, beneath four raking runs', () => {
  near(front(3.96, 23.8).depth, 0.37)
  near(front(3, 23.8).depth, 0)
  near(front(3, 24.5).depth, 0.37)
  near(front(3.96, 25.1).depth, 0)
  near(front(0.6, 16).depth, 2.009)
  near(front(0.6, 31).depth, 3.62)
  near(front(0.6, 38).depth, 3.824)
  near(front(0.6, 50).depth, 4.682)
  near(front(0.6, 60).depth, 6.052)
  near(top(2, -1).y, 5.465)
  near(top(2, 0.2).y, 27.45)
  near(top(3, 10).y, 84.735)
  near(top(3, 14).y, 84.495)
  near(top(3, 17).y, 81.6)
})

test('1035710: upward projection of mask, seams and crown on the 360 px source', () => {
  const c = Math.cos(0.91649549), s = Math.sin(0.91649549)
  for (const [x, y, d, px, py] of spec.sources[0].marks) {
    const scale = 577.47 / (c * (17.61 + d) + s * (y - 1.68))
    const u = 167.8 + scale * (x - 3.96)
    const v = 232.28 + scale * (s * (17.61 + d) - c * (y - 1.68))
    assert.ok(Math.hypot(u - px, v - py) < 4)
  }
})
