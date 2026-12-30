import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001029.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001029)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 120, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001029 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Stack and hidden envelope are not part of the wall study', () => {
  for (const id of [36933340,3752011442,3752011452]) {
    const f = [...features(tile.building)].find(f => f.id === id)
    assert.ok(f.properties.hide_3d || f.properties.render_min_height >= 86)
    assert.equal(match(f, f.loadGeometry(), spec.bin), undefined)
  }
  near(top(73,15).y,86.68)
  near(top(72,4).y,86.68)
  near(top(19,9.2).y,89.39)
})

test('Packed high and low lights and hood peaks project to nine controls', () => {
  const { plane, controls } = spec.fit
  for (const [x,y,u,v] of controls) {
    const p = points.find(p => Math.hypot(p.x-x,p.y-y) < 0.002)
    assert.ok(p, `missing control ${x}, ${y}`)
    const [a,b,c] = plane.map(([i,j,k]) => i*p.x + j*p.y + k)
    assert.ok(Math.hypot(a/c-u,b/c-v) < 5)
  }
})

test('Layered cornice, ledge and tall light on the churchyard face', () => {
  near(front(61.8,74).z,1.22)
  near(front(72.52,49.87).z,0.72)
  near(front(72.52,50).z,0.66)
  near(front(72.52,19.2).z,0.066)
  near(front(58.17,33.5).z,0.48)
})
