import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079143.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1079143)
const a = spec.ring[0], b = spec.ring[1]
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 1.05, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 260, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1079143 dispatches a bounded mesh on the nominated ground part', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Plaza: square tower is not replaced or capped by the podium', () => {
  const tower = [...features(tile.building)].find(f => f.id === 2747878442)
  assert.ok(tower)
  for(const r of tower.loadGeometry()) assert.equal(match(tower,[r],spec.bin),undefined)
  near(top(20,40).y,2.8) // Original low footprint underneath tower.
  assert.ok(points.every(p => p.y < 15))
  near(top(15,5).y,7.42)
  near(top(15,.1).y,7.97)
  near(top(-13,50).y,11.17)
  near(top(72,30).y,11.31)
  near(top(64,-10).y,2.8)
  near(top(25,79).y,14.79)
  near(top(25,95).y,3.82)
})

test('Plaza: shallow wall boxes and stepped lintel over low divided strip', () => {
  for(const x of spec.fit.posts) near(front(x,1).z,.31)
  near(front(2,1.2).kind,9.375)
  near(front(2,2.1).z,.145)
  near(front(2,2.43).z,.276)
  for(const x of spec.fit.highBoxes) near(front(x,7.2).z,.61)
  // Invert the wall reading back onto visible fixtures in the 960 px preview.
  const check = (x,y,[u,v]) => {
    const w = 1-.00175741*x+.00032008*y
    assert.ok(Math.hypot((12.18276*x+.16388*y+119)/w-u, (-1.25821*x-11.09774*y+698)/w-v) < 3)
  }
  spec.sources[0].boxCentersPx.forEach((p,i) => check(spec.fit.highBoxes[i],7.27,p))
  spec.sources[0].headerPx.forEach((p,i) => check(spec.fit.posts[i],2.36,p))
})
