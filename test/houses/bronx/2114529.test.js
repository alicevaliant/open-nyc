import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/bronx/2114529.js'
import spec from '../../../surveys/2114529.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = [spec.ring[0], spec.ring[5]], span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('finite, nondegenerate mesh within detail budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Crotona: rear step-down, paired high bands and clear central trough', () => {
  for (const x of [2, 16]) {
    near(top(x, 30).height, 9.31)
    near(top(x, 51).height, 9.26)
    near(top(x, 62).height, 7.13)
  }
  near(top(10, 30).height, 7.39)
  near(top(30, 3).height, 5.39)
  assert.equal(top(30, 14), undefined)
})

test('paired glass block lanterns, scalloped openings, arch and recessed gallery', () => {
  for (const x of [5.84, 14.46]) {
    near(top(x, 2.5).height, 15.51)
    assert.equal(front(x + 0.1, 14.67).kind, 9.375)
  }
  for (const x of [3.23, 16.93]) {
    near(front(x, 8).depth, 0.58)
    near(front(x, 6.4).depth, -0.28)
  }
  near(front(10.05, 10.21).depth, 1.32)
  near(front(10.25, 10.21).depth, 1.3)
  assert.equal(front(10.15, 9.77), undefined)
  near(front(10.15, 7.64).depth, 8.63)
  near(top(10.15, 6.5).height, 2.62)
})

test('Crotona: two projecting ledges and six glass-block courses around each corner', () => {
  for (const x of [5.84, 14.46]) {
    near(front(x + 0.77, 13.85).depth, 1.06)
    near(front(x + 0.77, 14).depth, 1.1)
    near(front(x + 0.77, 14.13).depth, 1.02)
    for (let i = 0; i < 6; i++) {
      const y = 14.32 + (i + 0.5) * 1.15 / 6
      assert.equal(front(x + 0.77, y).kind, 9.375)
      assert.equal(probe([x - 2, y, 2.6], [1, 0, 0]).kind, 9.375)
      if (i) near(front(x + 0.77, y - 1.15 / 12).depth, 1.275)
    }
  }
})

test('Crotona: the gate leaves a gap aligned with the recessed pair below the screen', () => {
  for (const x of [7.98, 10.14]) near(front(x, 3.87).depth, 4.47)
  for (const x of [8.42, 9.7]) {
    near(front(x, 3.87).depth, 8.49)
    near(front(x, 4.21).depth, 8.56)
  }
  near(front(9.06, 3.87).depth, 8.63)
  near(front(9.06, 5.62).depth, 8.22)
  near(front(9.06, 9.17).depth, 8.02)
})

test('raised terrace with intermediate landing and two stair flights', () => {
  near(top(10.48, -0.1).height, 2.62)
  for (let i = 0; i < 11; i++) near(top(10.48, -0.32 - 0.27 * i).height, 2.62 - i * 1.86 / 11)
  near(top(10.48, -4).height, 0.76)
  for (let i = 0; i < 4; i++) near(top(10.48, -4.64 - 0.34 * i).height, 0.76 - 0.19 * i)
  assert.equal(top(10.48, -6.2), undefined)
})
