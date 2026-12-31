import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2057862.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 2057862)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('2057862: packed geometry is finite and nondegenerate', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
})

test('Lisanti Chapel: the gated door stands between two barred lancets', () => {
  for (const x of [0.865,3.865]) {
    near(front(x,2.2).z,0.116)
    near(front(x+0.04,2.2).z,0.021)
    near(front(x,1.65).z,0.196)
  }
  near(front(2.36,1.02).z,0.116)
  near(front(2.58,1.02).z,0.059)
  near(front(2.36,4.65).z,0.123)
  near(top(2.56,-0.61).y,0.16)
  near(top(2.56,-0.38).y,0.32)
  assert.equal(top(2.56,-0.8),undefined)
})

test('Lisanti Chapel: gate stiles stop at the lintel and the ringed fanlight has its own grille', () => {
  const a = 2.36
  near(front(a+0.22,1.26).z,0.081) // wood rail between recessed panels
  near(front(a+0.22,1.58).z,0.059)
  near(front(a+0.22,2.04).z,0.081)
  for (const s of [-1,1]) {
    near(front(a+s*0.72,1.82).z,0.15) // fixing outside the gate
    near(front(a+s*0.07,2.73).z,0.021) // dark center behind the loop
    near(front(a+s*0.07,2.82).z,0.076)
    near(front(a+s*0.29,2.715).z,0.078)
    for (let i=0;i<6;i++) near(front(a+s*(0.022+i*0.104),2.58).z,0.109)
  }
  for (const [center,half] of [[0.865,0.31],[a,0.635],[3.865,0.31]]) {
    near(front(center-half-0.02,1.95).z,0.076) // midway through the return
    near(front(center-half-0.04,1.95).z,0.13)
  }
})

test('Lisanti Chapel: the wheel has an inner hoop and the bell hangs clear of the arch', () => {
  near(front(2.575,4.71).z,0.117)
  near(front(2.54,4.7).z,0.025)
  near(front(2.15,6.284).z,-0.11) // exposed axle
  near(front(2.61,6.24).z,-0.05) // bearing
  assert.equal(front(2.36,6.45),undefined)
})

test('Lisanti Chapel: open bellcote rises above a tapered pitched roof', () => {
  near(top(2.36,0.106).y,7.96)
  near(front(2.36,6.028).z,0.049)
  near(front(2.725,6.45).z,0.05)
  assert.equal(front(2.15,6.43),undefined)
  near(top(2.53,4.515).y,6.195)
  assert.ok(top(0.53,3).y<4.7)
  assert.ok(top(4.21,3).y<4.95)
  assert.equal(top(0.125,6.35),undefined)
})
