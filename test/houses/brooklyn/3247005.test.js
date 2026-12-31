import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3247005.js'
import spec from '../../../surveys/3247005.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1726 Sheepshead Bay Road: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('1726 Sheepshead Bay Road: skew auditorium roof, narrow shoulders and rear projection', () => {
  const axial = (x,d) => roof(0.96074764*x+0.27742382*d,0.96074764*d-0.27742382*x)
  for (const [x,d,h] of [[1.3,20,6.06],[3.8,29,13.16],[7.9,29,16.79],[15.6,29,19.47],
    [26.9,28,13.16],[30,23,3.61],[15.3,25,21.62],[10,45,20.86],[22.1,45,20.63],
    [21,51,17.18],[15,51,18.47],[16,59,7.47],[-6,40,6.06]]) near(axial(x,d).h,h)
  assert.equal(axial(-6,18), undefined)
  assert.equal(axial(20,63), undefined)
  near(roof(6,2.1).h,14.67)
  near(roof(17,2.1).h,16.01)
})

test('1726 Sheepshead Bay Road: eight lower lights, six upper and stepped crown', () => {
  for (const [i,x] of [6.11,9.57,12.57,15.68,18.81,21.98,24.83,28.14].entries()) {
    const low = front(x+0.23,6.82)
    assert.equal(low.kind,9.375)
    near(low.z,-0.21)
    const high = front(x+0.16,10.69)
    if (i === 0 || i === 7) assert.ok(high.z > 0.06)
    else near(high.z,-0.21)
  }
  for (const x of [4.36,8.06,14.17,20.31,26.14,29.47]) near(front(x,14.6).z,0.279)
  near(front(8.06,15.2).z,0.313)
  near(front(6.11,14.59).z,0.071)
  near(front(12,4.97).z,0.334)
  near(front(11.27,2.05).z,-0.56)
})

test('1726 Sheepshead Bay Road: inset frieze, rough upper shafts and spreading crest feet', () => {
  for (const x of [6.11,11.06,17.22,23.45,28.13]) {
    near(front(x+0.46,14.6).z,0)
    near(front(x+0.46,14.18).z,0.086)
    near(front(x+0.46,15.05).z,0.086)
  }
  for (const x of [8.06,14.17,20.31,26.14]) {
    const stone = front(x-0.4,15.49).z
    assert.ok(stone > 0.24 && stone < 0.31)
  }
  // Eight internal joints each way in a glass-block bay, as opposed to
  // the single central division of a conventional sash at the left.
  for (let j=1; j<9; j++) {
    near(front(15.68-0.93+1.86*j/9,6.66).z,-0.17)
    near(front(15.68,6.66-0.945+1.89*j/9).z,-0.15)
  }
  near(front(15.68,6.66).z,-0.21)
  near(front(6.11,6.66).z,-0.15)
  // A short rise between each level run and the much taller cap beside it.
  for (const [x,base] of [[7.05,15.4],[13.19,16.69],[16.27,17.26],
    [18.21,17.26],[21.29,16.69],[27.15,15.4]]) {
    const shoulder = roof(x,-0.04).h
    assert.ok(shoulder > base+0.06 && shoulder < base+0.3)
  }
})
