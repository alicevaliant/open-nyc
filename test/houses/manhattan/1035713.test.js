import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1035713.js'
import spec from '../../../surveys/1035713.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 90, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('370 Park Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('370 Park Avenue: deep triple loggia flanked by two tiers of incised sash', () => {
  for (let i = -5; i <= 5; i++) {
    const x = 31.34 + i * 5.38
    if (Math.abs(i) < 2) {
      near(front(x, 13).z, -2.11)
      near(front(x, 18).z, -2.25)
      near(front(x + 0.12, 21.23).z, 0.17)
    } else {
      for (const h of [11.4, 21.4]) {
        const p = front(x + 0.28, h)
        near(p.z, -0.28)
        assert.equal(p.kind, 9.375)
      }
    }
    near(front(x + 0.12, 31.84).z, 0.12)
    near(front(x, 26).z, Math.abs(i) < 3 ? 0.04 : 0)
    assert.equal(front(x, 34.26).kind, 9.375)
  }
})

test('370 Park Avenue: preserve street band, return and contact with elevated map parts', () => {
  const ground = front(4.5, 1.45)
  assert.ok(ground.kind > 1.1 && ground.kind < 1.2)
  near(ground.z, 0)
  for (const [x, d] of [[16, 6], [16, 21], [52, 5], [52, 16]]) near(roof(x, d).h, 38.68)
  assert.equal(cast([-2, 11.4, -9.26], [1, 0, 0]).kind, 9.375)
})
