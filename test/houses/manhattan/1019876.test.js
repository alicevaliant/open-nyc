import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1019876.js'
import spec from '../../../surveys/1019876.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -9], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 27th: two pitches, three high points, lower stepped annex with right return', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const [x, d, y] of [[4, 10, 13.0618], [12, 10, 13.13844], [8, 5.32, 15.55],
    [8.2, 10.8, 15.31], [8.4, 16.35, 15.43], [8, 23, 10.2], [12.6, 29, 7.03]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(8, 29), undefined)
})

test('Two pairs of tall stained lights flank a projecting paneled portal', () => {
  for (const x of [2.49, 3.32, 12.45, 13.28]) {
    const hit = front(x, 6.50)
    assert.ok(hit.kind > 9.125)
    near(hit.depth, 0.17)
  }
  near(front(7.46, 2).depth, -0.563)
  near(front(7.89, 8).depth, 0)
  near(front(7.89, 12.6).depth, -0.11)
})
