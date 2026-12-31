import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1043990.js'
import spec from '../../../surveys/1043990.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -4], [0, 0, 1])
const top = (x, d) => probe([x, 90, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('packed building stays within the individual triangle allowance', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-7)
})

test('215 East 73rd: stepped roof over a double-notched apartment plan', () => {
  near(top(14, 1).height, 28)
  near(top(14, 5).height, 31.55)
  near(top(14, 14).height, 34.7)
  assert.equal(top(4, 12), undefined)
  assert.equal(top(26, 12), undefined)
})

test('215 East 73rd: two lights above a barrel canopy, paired lanterns and iron rail', () => {
  const c = span * TILE / 8192
  for (const s of [-1, 1]) {
    near(front(c + s * 1.82, 3.1).depth, -0.5)
    near(front(c + s * 0.63, 4.3).depth, -0.18)
  }
  near(front(c, 7.35).depth, -0.36)
  near(front(c, 3.15).depth, -3)
  near(top(c, -2.4).height, 3.41)
})

test('215 East 73rd: left grille at the threshold, right leaf swings into a lined opening', () => {
  const c = span * TILE / 8192
  for (const x of [-.8, -.6, -.4, -.2]) near(front(c + x, 1.23).depth, -.09)
  near(front(c - .5, 1.23).depth, 1.3)
  near(front(c - .5, 1.5).depth, -.10)
  near(front(c - .9, 1.5).depth, -.08)
  near(front(c + .748, 1.23).depth, .444)
  near(front(c + .2, 1.23).depth, 1.3)
  near(front(c + .2, 2.6).depth, 1.3)
  const arch = probe([c, 1, .6], [0, 1, 0])
  near(arch.height, 2.71)
})

test('215 East 73rd: each quoined pier has a tapered planter and a round-headed tablet', () => {
  const c = span * TILE / 8192
  for (const s of [-1, 1]) {
    const x = c + s * 1.82
    const rim = front(x, .6).depth
    assert.ok(rim < -1.16 && rim > -1.22)
    assert.ok(front(x, .08).depth > rim + .1)
    assert.ok(front(x, 1.64).depth < -.94)
    near(front(x, 7.69).depth, -.25)
    assert.ok(front(x + .17, 7.75).depth < -.28)
    near(front(x + .23, 7.75).depth, -.22)
  }
})
