import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1030880.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1030880)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 120, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1030880 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Nave, lower gables and the low rear wing retain distinct roof levels', () => {
  near(top(10.04,8).y,18.68)
  near(top(22.97,7).y,13.41)
  near(top(33.02,6).y,14.88)
  near(top(32,26).y,4.86)
  near(top(32,22).y,3.74)
})

test('Only the western buffer copy yields an empty illustrated mesh', () => {
  const data = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6155.gz', import.meta.url))))
  const clip = [...features(data.building)].find(f => f.id === 2692419310)
  const study = studiesFor('4824,6155')
  const group = clip.loadGeometry().find(r => study(clip, [r], spec.bin))
  const batch = new Batch()
  study(clip,[group],spec.bin)(batch)
  assert.equal(batch.pack().index.length,0)
  assert.equal(study(clip,[group.slice(1)],spec.bin),undefined)
})

test('Circular lights, raised doors, recessed arch and full-width stair', () => {
  near(front(10.17, 12.48).z, 0.105)
  near(front(10.17, 15.14).z, 0.24)
  near(front(10.28, 4.35).z, 0.21)
  near(front(10.28, 7.19).z, 0.71)
  near(front(10.28, 8.66).z, 1.18)
  near(front(14.76, 4.41).z, 0.39)
  near(front(6.03, 4.41).z, 0.39)
  near(front(6.03, 0.08).z, 2.31)
  assert.ok(top(10.04, 12.98).y > 25)
})

test('Packed oculus spans the four reading marks in the entrance plane', () => {
  const { plane, controls } = spec.fit
  for (const [x,y,u,v] of controls.slice(0,4)) {
    const p = points.find(p => Math.hypot(p.x-x,p.y-y) < 0.002)
    assert.ok(p)
    const [a,b,c] = plane.map(([i,j,k]) => i*p.x + j*p.y + k)
    assert.ok(Math.hypot(a/c-u,b/c-v) < 13)
  }
})
