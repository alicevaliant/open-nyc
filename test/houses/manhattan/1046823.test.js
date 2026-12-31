import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1046823.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1046823)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 60, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1046823 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Park window: transom, three pairs of lights and six short divided heads', () => {
  for (const center of [20.11,21.65,23.19]) {
    near(front(center,11.7).z,-.91)
    for (const side of [-1,1]) {
      const x = center+side*.385
      near(front(x,9.4).z,-.92)
      near(front(x,14.46).z,-.94)
      near(front(x,15).z,-.97)
      near(front(x+.16,15).kind,9.375)
    }
    // A third pierced tier only over the middle pair.
    near(front(center,17.25).z,center === 21.65 ? -.87 : -1.11)
  }
  for (const x of [20.88,22.42]) near(front(x,11.7).z,-.86)
})

test('Park gable: two recessed slots between the pale courses', () => {
  for (const x of [20.8,22.5]) {
    near(front(x,22).z,-.28)
    near(front(x-.33,22).z,.09)
    near(front(x+.33,22).z,.09)
    near(front(x,23.18).z,.1)
  }
})

test('Park Avenue gable and crossing: photograph in local metres', () => {
  for (const [x,h,d,u,v] of spec.sources[0].marksPx) {
    const [X,Y,W] = spec.fit.projection.map(([a,b,c,t]) => x*a+h*b+d*c+t)
    assert.ok(Math.hypot(X/W-u,Y/W-v)<10)
  }
  for (let j=0; j<6; j++) {
    const hit = front(19.34+.77*(j+.5),10.5)
    near(hit.z,-1.11)
    near(hit.kind,9.375)
  }
  near(front(21.35,2).z,-1.07)
  near(front(26.25,4).z,.26)
  near(top(21.65,9).y,26.28)
  near(top(21.55+.035,23.6).y,44.21)
  near(top(28.9,23.6).y,19.53)
  near(top(8,9).y,24.48)
  near(top(8,16).y,16.98)
  for (const d of [4.475,9.065,13.655,18.245]) {
    const hit = probe([33,11,-d],[ -1,0,0 ])
    near(hit.x,27.16)
    near(hit.kind,9.375)
  }
})
