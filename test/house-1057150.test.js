import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1057150.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1057150)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 50, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1057150 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('329 West 101st: five top arches over six lower arches and two projecting bows', () => {
  const { pairs, tiers, attic, projection } = spec.fit
  const controls = [...pairs.slice(0, 2).map(x => [x, 5.787]),
    ...pairs.slice(2, 4).map(x => [x, tiers[0][1]]), ...attic.map(x => [x, 19.588])]
  for (const [i, [x, y]] of controls.entries()) {
    const [p, q, w] = projection.map(([a, b, c]) => a*x + b*y + c)
    const [u, v] = spec.sources[0].controlsPx[i]
    assert.ok(Math.hypot(p/w-u, q/w-v) < 6)
    const pane = front(x, y-0.14)
    near(pane.kind, 9.375)
    near(pane.z, -0.18)
  }
  for (const x of pairs) near(front(x+0.19,5.32).kind,9.375)
  for (const x of [1.54, 3.55, 11.42, 13.51]) {
    for (const [y] of tiers) near(front(x,y+0.57).z, 0.16)
  }
  near(top(7.39, -1.27).y, 0.45)
})

test('329 West 101st: shallow drain valley, rooftop block and open side courts', () => {
  for (const d of [1, 13, 23]) near(top(7.23,d).y, 21.327 + 0.03757*Math.abs(d - 13.163))
  near(top(7.4, 5.12).y, 24.4)
  for (const x of [1,14]) assert.equal(top(x,14.2), undefined)
  assert.ok(points.every(p => p.z < 1.9))
})
