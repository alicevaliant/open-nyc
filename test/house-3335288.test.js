import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3335288.json' with { type: 'json' }

const [tx, ty] = spec.tile
const file = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 3335288))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3335288)(m)
const { position, index, detail } = m.pack()
const points = inwardPoints(position, spec.ring)

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, y: p.y, depth: p.z, kind }))
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 90, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('Victory: crossed ridges, spire and Throop Avenue rose and lancets', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
  near(top(11.15, 8).y, 25.95)
  near(top(2.475, 10).y, 11.555)
  near(top(2.475, 28.1).y, 25.95)
  near(top(23.8, 19.7).y, 49.3, 0.02)
  near(top(7.1, 51.9).y, 14.58)
  near(front(11.2, 2).depth, -0.6)
  near(front(9.5, 15.33).depth, -0.09)
  near(front(8, 15.33).depth, -0.29)
  for (const x of [6.73, 8.14, 9.55, 12.85, 14.26, 15.67])
    near(front(x, 8.6).depth, -0.165)
  const [a,b,c,d,e,f,g,h] = spec.fit.projection
  for (const [x,y,px,py] of spec.sources[0].marks) {
    const w = g*x + h*y + 1
    assert.ok(Math.hypot((a*x+b*y+c)/w-px, (d*x+e*y+f)/w-py) < 9)
  }
})
