import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3000256.js'
import spec from '../../../surveys/3000256.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.9, v * x - u * z))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -15], [0, 0, 1])
const top = (x, d) => probe([x, 135, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Brooklyn Borough Hall: six free-standing shafts, deep windows and plaza stair', () => {
  for (const x of [0.67, 3.99, 7.37, 10.69, 14.01, 17.41]) {
    const shaft = front(x, 8.4)
    assert.ok(shaft.depth > 1.48 && shaft.depth < 1.57)
  }
  for (const x of [-13.9, -10.65, -7.55, -4.37, -1.19, 2.37, 5.63, 8.9, 12.24,
    15.58, 19, 22.11, 25.15, 28.2, 31.4]) {
    near(front(x + 0.16, 10.14).depth, 5.81)
    assert.equal(front(x + 0.16, 10.14).kind, 9.375)
  }
  for (let i = 0; i < 18; i++) {
    near(probe([9, 4, i * 0.28 - 3.26], [0, -1, 0]).height, (i + 1) / 6)
  }
})

test('plaza entrance: four recessed lights per outer door, uninterrupted wider middle field', () => {
  for (const x of [5.63, 12.24]) {
    for (const dx of [-0.71, -0.24, 0.24, 0.71]) {
      const light = front(x + dx, 5.5)
      near(light.depth, 5.8)
      assert.equal(light.kind, 9.375)
      near(front(x + dx, 3.9).depth, 5.72)
      near(front(x + dx, 6.4).depth, 5.72)
    }
    near(front(x, 5.5).depth, 5.7)
    near(front(x + 0.97, 5.5).depth, 5.6)
  }
  for (const dx of [-1, 0, 1]) near(probe([8.9 + dx, 5.5, 3], [0, 0, 1]).depth, 5.79)
  for (const x of spec.fit.columns) {
    near(front(x, 4.46).depth, 1.45)
    near(front(x, 4.62).depth, 1.455)
    assert.ok(front(x, 4.75).depth > 1.49)
  }
})

test('Pitched wings, belfry stages and crown remain distinct', () => {
  near(top(-12, 5.6).height, 17.62)
  near(top(24.9, 32).height, 19.54)
  near(top(-7.4, 32).height, 20.22)
  near(top(0, 21.2).height, 19.63)
  near(top(8.8, 21.25).height, 44.88)
  assert.equal(top(8.8, 34), undefined)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})
