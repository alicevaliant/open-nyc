import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1083346.js'
import spec from '../../../surveys/1083346.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1083346: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('55 Water: only the terrace, inclined outlook and glazed top, not either tower', () => {
  near(roof(40, 31).h, 10.21)
  near(roof(2, 4).h, 11.858)
  near(roof(40, 4).h, 12.96)
  near(roof(50, 2).h, 23.01)
  near(front(12, 8).z, 0.04)
  near(front(12, 10).z, 0.24)
  assert.equal(front(50.15, 16.53).kind, 9.375)
  assert.equal(roof(-31, 35), undefined)
  assert.ok(points.every(p => p.y < 23.02))
})

test('55 Water: narrow end lights and divided center sit behind the river wall', () => {
  for (const x of [8, 18]) near(front(x, 3.4).z, 0)
  for (const x of [9, 11.5, 15, 17]) {
    const pane = front(x, 3.4)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -0.16)
  }
  for (const x of [9.9, 13, 16.2]) near(front(x, 3.4).z, -0.07)
  const inside = [11, 3.4, -0.04]
  near(cast(inside, [0, 1, 0]).h, 4.13)
  near(cast(inside, [0, -1, 0]).h, 2.6)
  near(front(11, 4.2).z, 0.15)
  near(front(11, 2.54).z, 0.1)
})

test('55 Water: the upper ribbon has a pale return and a single divider below its lip', () => {
  near(front(0.25, 8).z, 0.23)
  near(front(21, 8).z, 0.04)
  near(front(21.6, 8).z, 0.17)
  near(front(22, 8).z, 0.04)
  near(front(22, 9.2).z, 0.29)
})
