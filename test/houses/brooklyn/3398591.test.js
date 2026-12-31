import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3398591.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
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

test('Dean: short lights change hands across eighteen three-bay registers', () => {
  for (let n = 0; n < 18; n++) {
    const y = 5.42 + n*3.356
    const axes = n < 6 ? [1.88,7.03,11.72] : n < 10 ? [1.87,7.6,11.69]
      : n < 14 ? [2.51,7.08,12.13] : [1.91,7.09,11.87]
    const hands = n === 0 ? 'LRR' : n < 6 || n >= 14 ? 'RRR' : n < 10 ? 'RLR' : 'LRL'
    for (const [j,x] of axes.entries()) {
      const dx = hands[j] === 'R' ? 0.6 : -0.6
      near(front(x+dx,y+0.6).z,0.14) // opaque foot
      near(front(x-dx,y+0.6).kind,9.375)
      near(front(x+dx,y+2).z,0.12)
      near(front(x,y+3).z,0.23)
    }
  }
})

test('Flatbush: stepped panel ends return to a common glass line', () => {
  const [a,,,d] = spec.ring
  const side = meshProbe(rotatedPoints(position,[d,a]),index,detail)
  const depth = (x,n,dy = 3) => side([x,5.42+n*3.356+dy,2],[0,0,-1]).z
  near(depth(17.5,5),0.52)
  near(depth(21.85,5),0.23)
  near(depth(19.1,6),0.52)
  near(depth(21.85,6),0.37)
  near(depth(25.21,6),0.23)
  near(depth(21.85,10),0.23)
  for (const x of [17.6,21.2,26.2]) near(depth(x,8,1.5),0.12)
  const head = side([17.6,5.42+8*3.356+2,0.4],[0,1,0])
  near(head.y,5.42+8*3.356+2.88)
})
