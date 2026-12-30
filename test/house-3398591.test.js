import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3398591.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 3398591)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 150, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('Dean: inferred three-level roof and cantilevered eastern frontage', () => {
  assert.ok(index.length > 0 && index.length <= 3 * 12000)
  near(top(-6,11).y,65.828)
  near(top(9,8).y,106.1)
  near(top(31,1).y,79.252)
  near(top(49,5).y,79.252)
  assert.ok(front(33,14).z < -1.8)
  assert.ok(front(33,24).z > -0.01)
  near(front(20,36).z,-2.1)
  near(front(20,37.5).z,-2.03)
  near(front(19.45,37.5).z,-2.06)
  near(front(19.45,37.5).kind,9.375)
})

test('Dean: broad red modules and offset silver ribbons beneath the tower', () => {
  for (const [i,axes] of spec.fit.redBays.entries()) {
    const y = 5.42 + (spec.fit.bands[i] + 0.5)*3.356
    for (const x of axes) {
      near(front(x - 0.65,y).kind,9.375)
      near(front(x + 0.65,y).kind,9.375)
      near(front(x,y).z,0.155)
    }
  }
  near(front(4,7).z,0.045)
  near(front(10.1,40).z,0.045)
  assert.ok(front(4,92).z < -1.6)
})
