import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1002648.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1002648)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('1002648 stays under the illustrated mesh budget without degenerate triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})

test('Baxter Street: the two nave slopes end above unequal side roofs', () => {
  near(top(2, 18).y, 17.739)
  near(top(5.95, 10).y, 19.8641)
  near(top(9, 10).y, 18.209)
  near(top(-2, 15).y, 11.48)
  near(top(14, 15).y, 15.446)
  near(top(15, 6).y, 17.795)
  assert.equal(top(-5, 10), undefined)
  assert.equal(top(17, 10), undefined)
})

test('Baxter: stepped wings carry three ranks of paired recessed lights', () => {
  for (const [axis, depth] of [[-2.955, 1.38], [14.757, 1.67]]) {
    for (const y of [9.2, 12.15, 15.36]) {
      for (const dx of [-0.49, 0.69]) {
        const hit = front(axis + dx, y)
        assert.ok(hit.kind > 9.125)
        near(hit.z, depth - 0.225)
      }
      assert.ok(front(axis, y).z > depth)
    }
  }
  near(front(2.55, 11.31).z, -0.25)
  near(front(9.63, 11.31).z, -0.25)
  near(front(6, 2.11).z, -0.287)
  near(front(6, 21.12).z, 0.012)
})
