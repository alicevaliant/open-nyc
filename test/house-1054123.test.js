import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1054123.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1054123)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)

test('1054123 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('East 127th Street: packed crowns and sills follow the photographed lights', () => {
  const { axes, tiers, projection } = spec.fit
  const targets = []
  for (const i of [2, 1, 0]) for (const x of axes) {
    const [sill, crown] = !i && x === axes[2] ? [2.28, 5.23] : tiers[i]
    targets.push([x, crown], [x, sill])
  }
  for (const [i, [x, y]] of targets.entries()) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.003 && p.z < -0.13)
    assert.ok(p, `missing cut ${i}`)
    const [u, v, w] = projection.map(([a, b, c]) => a * p.x + b * p.y + c)
    const [s, t] = spec.sources[0].marksPx[i]
    assert.ok(Math.hypot(u / w - s, v / w - t) < 10, `control ${i}: ${u / w},${v / w}`)
  }
})

test('20 East 127: reveals, double door, stoop, cornice and descending deck', () => {
  for (const x of spec.fit.axes) for (const y of [7.05, 10.12]) {
    const p = front(x, y)
    near(p.z, -0.158)
    assert.equal(p.kind, 9.375)
  }
  near(front(4.75, 3.9, 0.25).z, -0.169)
  near(top(4.64, -0.8).y, 2.28)
  near(top(4.64, -3.02).y, 2.28 * 5 / 13)
  near(front(2.5, 14).z, 0.59)
  near(top(3, 2).y, 13.022)
  near(top(3, 11).y, 12.427)
})
