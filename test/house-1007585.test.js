import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1007585.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1007585)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1007585: finite, non-degenerate packed triangles under the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Spring and Mercer: three and ten recessed sashes beneath alternating heads', () => {
  for (const y of [7.7, 12, 16.3, 20.8]) {
    for (const x of [1.2, 3.5, 5.93]) near(front(x, y).z, -0.245)
    for (let i = 0; i < 10; i++) {
      const sash = probe([-0.32, y, -1.15 - i * 2.327], [1, 0, 0])
      assert.equal(sash.kind, 9.375)
    }
  }
  near(front(2.57, 8).z, 0.19)
  near(front(1.18, 2).z, -0.245)
  near(front(3.48, 2).z, -0.108)
  for (const d of [5.7, 7.9, 15.3, 17.52]) {
    assert.equal(probe([-3, 1.79, -d], [1, 0, 0]).kind, 0)
  }
  near(top(3.4, -0.38).y, 23.5)
  near(top(4, 4).y, 23.395)
  near(top(2.8, 16).y, 25.805)
  near(top(6.45, 6).y, 26.79)
  near(top(-1, 4).y, 19.34 + 0.062)
})
