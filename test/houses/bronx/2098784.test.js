import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, rotatedPoints, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2098784.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 2098784))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 2098784)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 80, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`)

test('2098784: only the nominated ring builds a finite mesh within budget', () => {
  assert.equal(match(feature, [rings[0].slice(1)], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000, `${index.length/3} triangles`)
})

test('Kingsbridge: twin cone tips flank the raised gate, with monitored shed behind', () => {
  for (const x of [-2.2, 16.55]) near(top(x, -4.4).y, 43)
  near(top(6, 5).y, 17.95)
  near(top(6, 20).y, 25)
  near(top(6, 59.7).y, 39.13)
  near(top(6, 100).y, 24.63)
  assert.ok(front(-22.2, 10).kind > 9.125)
  assert.equal(front(-21, 10).kind, 0)
  assert.ok(front(8.1, 29).kind > 9.125)
})

test('Kingsbridge: triple slits and far round head cut into the tower shafts', () => {
  function radial(x, angle, y) {
    const s = Math.sin(angle), c = Math.cos(angle)
    const hit = probe([x + 7*s, y, 4.4 + 7*c], [-s, 0, -c])
    return { kind: hit.kind, radius: Math.hypot(hit.x-x, hit.z-4.4) }
  }
  for (const degrees of [-33, -22.5, -12]) {
    const angle = degrees * Math.PI/180
    const glass = radial(-2.2, angle, 14.4)
    const wall = radial(-2.2, angle, 16.2)
    assert.ok(glass.kind > 9.125)
    assert.equal(wall.kind, 0)
    near(wall.radius - glass.radius, 0.2)
  }
  assert.equal(radial(-2.2, -27*Math.PI/180, 14.4).kind, 0)
  const angle = -50.25*Math.PI/180
  const crown = radial(16.55, angle, 11.18)
  const wall = radial(16.55, angle, 11.4)
  assert.ok(crown.kind > 9.125)
  assert.equal(wall.kind, 0)
  near(wall.radius - crown.radius, 0.26)
})

test('Kingsbridge: the west wing arch narrows above the spring and sits forward of the lower sash', () => {
  const lower = front(-22.4, 4.25)
  const upper = front(-22.2, 11.35)
  const shoulder = front(-22.55, 11.42)
  assert.ok(lower.kind > 9.125 && upper.kind > 9.125)
  assert.equal(shoulder.kind, 0)
  near(shoulder.z - upper.z, 0.26)
  near(shoulder.z - lower.z, 0.32)
})
