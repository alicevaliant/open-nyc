import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Matrix3, Vector3 } from 'three'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1081239.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1081239)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('1081239 stays under the illustrated mesh budget without degenerate triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})

test('East 68th: sloping nave planes, rear polygon and belfry', () => {
  near(top(2, 10).y, 15.745)
  near(top(8, 40).y, 15.732)
  near(top(4, 57).y, 15.38)
  near(top(14, 47).y, 6.74)
  assert.equal(top(15, 25), undefined)
  assert.ok(top(14.56, 8.1).y > 23.8)
})

test('Saint Catherine: paired wood leaves, triplet of leaded lancets, recessed belfry', () => {
  for (const u of [3.6, 7.43]) {
    near(front(u+0.242, 2.381).z, -0.226)
    near(front(u-0.242, 2.381).z, -0.226)
    near(front(u, 4.622).z, -0.33)
  }
  for (const x of [3.54,5.48,7.43]) {
    const p = front(x+0.09, 10.19)
    near(p.z, -0.216)
    assert.ok(p.kind > 9.125)
  }
  near(front(5.46, 18.21).z, 0.186)
  near(front(13.82, 19).z, -6.056)
  near(front(15.41, 19).z, -6.056)
  near(top(4, -1.1).y, 0.8)
})

test('East 68th: portal and lancet crowns project onto their recorded arcs', () => {
  const { controls, apices } = spec.sources[0]
  const [a,b,c,d] = controls.map(([, ,u,v]) => new Vector3(u,v,1))
  const scale = c.applyMatrix3(new Matrix3().set(b.x,d.x,a.x, b.y,d.y,a.y, 1,1,1).invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  for (const [i, [x, , ,y]] of spec.fit.openings.entries()) {
    const p = points.find(p => Math.abs(p.z) < 0.001 && Math.hypot(p.x-x,p.y-y) < 0.001)
    assert.ok(p)
    const q = a.clone().addScaledVector(b,p.x/10.95).addScaledVector(d,(15-p.y)/13.88)
    const [u,v] = apices[i]
    assert.ok(Math.hypot(q.x/q.z-u, q.y/q.z-v) < 3)
  }
})

test('Four shared bars, a low division at the sides and a high division in the middle', () => {
  for (const x of [3.54,5.48,7.43]) {
    for (const h of [8.87,9.96,11.06,12.14]) {
      for (const u of [x-0.28,x+0.28]) near(front(u,h).z, -0.14)
      assert.ok(front(x+0.12,h+0.12).z < -0.17)
    }
  }
  near(front(5.48,13.22).z, -0.14)
  assert.ok(front(5.48,8.32).z < -0.17)
  for (const x of [3.54,7.43]) {
    near(front(x,8.32).z, -0.14)
    assert.ok(front(x,13.22).z > -0.1)
  }
})

test('Stone hoods project beyond their niches; the lantern and belfry crest stand proud', () => {
  const x = 5.47
  for (const u of [x-0.522,x+0.522]) {
    near(front(u,6.56).z, 0.523)
    assert.ok(front(u,5.5).z > 0.4)
  }
  near(front(x,7.88).z, 0.653)
  near(front(x,4.09).z, 0.313)
  near(front(14.615,17.095).z, -5.58)
})
