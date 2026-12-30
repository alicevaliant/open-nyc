import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1043838.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1043838)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('1043838: packed geometry is finite and nondegenerate', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
})

test('East 62nd: triplets flank a stepped doorway below the rose', () => {
  for (const x of [1.96,13.38]) {
    for (const a of [x-0.66,x,x+0.66]) {
      near(front(a,6).z,0.04)
      near(front(a,3.3).z,0.13)
    }
    near(front(x+0.25,1).z,0.11)
  }
  near(front(7.64,9.46).z,0.27)
  near(front(7.22,2.5).z,0.47)
  near(front(7.64,6.17).z,1.74)
  for (let i=0;i<6;i++) near(top(8.31,-2.31-i*0.3).y,1.08-i*0.18)
  assert.equal(top(8,-4.1),undefined)
})

test('East 62nd: short high gable and low rear corners on the notched plan', () => {
  near(top(7.64,1.6).y,14.59)
  near(top(8.64,2).y,13.31)
  near(top(7,12).y,8.96)
  for (const [x,d] of [[4.63,15.18],[9.82,15.35],[3.19,15.08]]) assert.ok(top(x,d).y >= 8.79)
  assert.equal(top(0.7,17),undefined)
  near(top(2,26).y,4.8)
  near(top(7,26).y,9.5+0.24*(26-24.9)/(28.71-24.9))
})
