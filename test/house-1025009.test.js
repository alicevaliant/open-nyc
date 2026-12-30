import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1025009.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1025009)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1025009 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('325 West 45th: six second-tier heads and three center pairs', () => {
  const { axes, heads, projection } = spec.fit
  for (const [i, x] of axes[2].entries()) {
    const [a,b,w] = projection.map(([l,r,t]) => (38.29+x)*l+heads[1]*r+t)
    const [u,v] = spec.sources[0].marksPx[i]
    assert.ok(Math.hypot(a/w-u,b/w-v) < 8)
    near(front(38.29+x,4.38).kind, 9.375)
  }
  for (const x of axes[1]) near(front(19.65+x,15.6).kind, 9.375)
  near(front(6,spec.fit.belt).z, 0.31)
})

test('325 West 45th: cut-back slots, canopy, roof deck and two higher levels', () => {
  near(top(5,4).y, 28.27)
  near(top(27,20).y, 31.53)
  near(top(26,8.6).y, 39.81)
  near(top(35.96,-1).y, 3.13)
  assert.equal(top(16.5,5), undefined)
  assert.equal(top(36,6).y < 3.2, true)
})
