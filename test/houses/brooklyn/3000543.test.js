import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3000543.js'
import spec from '../../../surveys/3000543.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 50, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Saint Nicholas Antiochian Orthodox Cathedral: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})


test('Saint Nicholas: projecting vestibule and tower pair precede the sloping nave', () => {
  for (const d of [5.4,16.27,27]) {
    near(roof(6+d*0.032,d).h,19.13)
    near(roof(3.64+d*0.032,d).h,15.355)
    near(roof(8.36+d*0.032,d).h,15.355)
  }
  near(roof(6.33,1.36).h,5.265)
  for (const x of [1.21,11.43]) near(roof(x,1.36).h,12.98)
  near(roof(5.97+0.032*31,31).h,15.69)
  near(roof(-3.41,30.3).h,4.15)
  assert.equal(roof(-2,1),undefined)
})

test('Saint Nicholas: stopped chamfers and recessed lancets on the tower returns', () => {
  const trace = meshProbe(points, index, detail)
  for (const [x,inward] of [[1.21,1],[11.43,-1]]) {
    for (const side of [-1,1]) {
      const u=x+side
      // A square foot, sloping stop, narrow shaft, and square cap.
      assert.ok(front(u,5.4).z>0)
      near(front(u,6.17).z,-0.165)
      near(front(u,8.2).z,-0.39)
      assert.ok(front(u,12.28).z>0)
    }
    const cheek = z => trace([6,7.64,z],[-inward,0,0])
    assert.equal(cheek(-1.46).kind,9.375)
    near((cheek(-1.46).x-x)*inward,1.195)
    near((cheek(-1.21).x-x)*inward,1.355)
  }
})

test('Saint Nicholas: each porch mullion forks below a glazed foil', () => {
  for (const x of [3.41,9.18]) {
    near(front(x,2.8).z,0.168)
    for (const offset of [-0.24,0.24]) {
      const pane=front(x+offset,3.23)
      assert.equal(pane.kind,9.375)
      near(pane.z,0.101)
      near(front(x+offset,3.44).z,0.168)
    }
    assert.equal(front(x,3.62).kind,9.375)
  }
})

test('Saint Nicholas: divided rose, four upper lancets, forward lower pair and bowed hood', () => {
  for (const x of [3.32,5.21,7.11,9.08]) {
    const hit=front(x+0.15,6.16)
    near(hit.z,-2.23)
    assert.equal(hit.kind,9.375)
  }
  for (const x of [3.41,9.18]) near(front(x+0.18,2.61).z,0.101)
  near(front(6.04,11.84).z,-2.14)
  near(front(6.04,11.98).z,-2.22)
  assert.equal(front(6.04,11.98).kind,9.375)
  assert.ok(front(6.33,2.61).z>1.1)
  assert.ok(front(6.33,3.51).z<front(6.33,2.61).z)
})
