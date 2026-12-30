import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001235.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001235)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001235 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('20 Vesey: both ridge lines, deck, rear caps and the open notch', () => {
  near(top(7, 3.63).y, 51.495)
  near(top(12, 5.4).y, 48.34)
  near(top(12, 8.84).y, 51.46)
  near(top(7, 12).y, 48.665)
  near(top(17, 14).y, 53.1)
  near(top(18, 20).y, 51.43)
  near(top(12, 24).y, 52.14)
  near(top(18, 24).y, 54.89)
  assert.equal(top(8, 24), undefined)
})

test('20 Vesey: packed edges follow the photographed central bay', () => {
  const { controls, projection } = spec.fit
  for (const [x, y, u, v] of controls.slice(0, 12)) {
    const p = points.find(p => Math.hypot(x - p.x, y - p.y) < 0.001)
    assert.ok(p, `missing edge ${x}, ${y}`)
    const [a, b, w] = projection.map(([l, r, k]) => p.x * l + p.y * r + k)
    assert.ok(Math.hypot(a / w - u, b / w - v) < 4.5)
  }
})

test('20 Vesey: three convex stacks, medallions and projecting upper rails', () => {
  for (const x of spec.fit.axes) {
    for (const y of [16, 19.4, 23.4, 26.6]) {
      const middle = front(x + 0.34, y)
      assert.equal(middle.kind, 9.375)
      assert.ok(middle.z - front(x + 2.31, y).z > 0.3)
    }
    assert.ok(front(x, 17.98 + 0.4).z > 0.84)
    near(front(x + 1, 42.96).z, 1.12)
  }
})
