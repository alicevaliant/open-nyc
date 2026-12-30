import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034799.js'
import spec from '../../../surveys/1034799.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('5 West 54th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('Starr House: front slope, raised central deck and lower split rear', () => {
  for (const [x, d, h] of [[2, 1.8, 20.19], [5, 8, 21.96], [2, 11, 24.935], [5, 15, 24.935],
    [1, 15, 28.72], [4, 20, 21.42], [1.5, 26, 16.73], [6, 26, 1.54]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(5, 28.1), undefined)
  assert.equal(roof(1.5, -1.29), undefined)
  near(roof(1.5, -1.19).h, 0.13)
})

test('Starr House: west gate, pierced light pairs, two trios and deep cornice', () => {
  near(front(1.35, 1.66).z, -0.55)
  for (const [y, xs] of [[1.91, [3.72, 6.11]], [6.04, [1.29, 6.07]], [10.37, [1.33, 3.81, 6.1]],
    [14.22, [1.39, 3.88, 6.12]]]) {
    for (const x of xs) {
      near(front(x, y).z, -0.23)
      assert.equal(front(x, y).kind, 9.375)
    }
  }
  assert.equal(front(3.8, 7.27).kind, 0)
  near(front(3.81, 17.25).z, 0.767)
})
