import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087756.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1087756)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1087756 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('150 Nassau: rear terrace, two eaves and four measured hip slopes', () => {
  near(top(7,17).y,74.13)
  near(top(18,16).y,78.33)
  near(top(10,10).y,79)
  near(top(9,5.29).y,88.65)
  for (const [x,d] of [[4,5],[26,5],[13,2.5],[14,8.2]]) {
    const y = Math.min(76.699+2.24147*d,100.087-2.17827*d,73.774+2.29265*x,150.766-2.49293*x)
    assert.ok(Math.abs(top(x,d).y-y) < 0.01)
  }
})

test('150 Nassau: Spruce paired bays, stepped upper arcade and corner glazing', () => {
  const { axes, tiers, projection } = spec.fit
  const s = Math.hypot(2.31129,27.6117)
  const spruce = (x,y) => probe([(s-x)*2.31129/s-3,y,-(s-x)*27.6117/s-3*2.31129/27.6117], [1,0,2.31129/27.6117])
  for (const [i,[u,v]] of spec.sources[0].marksPx.entries()) {
    const x = axes[Math.floor(i/2)] + (i%2 ? 0.99 : -0.99)
    const [a,b,w] = projection.map(([l,r,t]) => l*x+r*tiers[8][1]+t)
    assert.ok(Math.hypot(a/w-u,b/w-v) < 5)
    near(spruce(x,53.34).kind,9.375)
  }
  near(spruce(axes[1],75).x,14.5)
  for (const x of axes.slice(3)) near(spruce(x,75).kind,9.375)
  near(front(3.1,75).kind,9.375)
})
