import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1017839.js'
import spec from '../../../surveys/1017839.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 90, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('44 Union Square: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('44 Union Square: two ranks of seven recessed sash bays and projecting portico', () => {
  for (const x of [2.3, 5.17, 8.72, 12.09, 15.45, 19.01, 22]) {
    for (const y of [6.99, 11.21]) {
      const p = front(x + 0.17, y)
      near(p.z, -0.2)
      assert.equal(p.kind, 9.375)
    }
  }
  near(front(7.14, 9.2).z, 0.46)
  near(front(10.19, 9.2).z, 0.686)
  near(front(12.09, 16.24).z, 0.607)
  near(front(4, 14.95).z, 0.74)
  assert.ok(front(10, 2).kind > 1.2 && front(10, 2).kind < 1.25)
})

test('44 Union Square: paired leaves and five pointed lights behind a projecting transom rail', () => {
  near(front(12.09, 6.65).z, -0.1)
  near(front(11.63, 7.41).z, -0.067)
  for (let i = 0; i < 5; i++) {
    const x = 11.3 + (i + 0.5) * 1.58 / 5
    assert.equal(front(x, 8.29).kind, 9.375)
    for (const dx of [-0.079, 0.079]) near(front(x + dx, 8.29).z, -0.14)
  }
  for (const x of [10.19, 14.03]) {
    near(front(x, 5.91).z, 0.793)
    near(front(x, 13.06).z, 0.648)
    near(front(x, 13.26).z, 0.737)
    near(front(x, 13.41).z, 0.74)
  }
})

test('44 Union Square: three recessed panels alternating with two pierced lengths on each wing', () => {
  // Approximate horizontal section across the 2010 view, x = 40…912.
  const at = pixel => front((pixel - 40) / 872 * 24.532, 16.02)?.z
  for (const pixel of [79, 173, 270, 672, 771, 870]) near(at(pixel), 0.15)
  for (const pixel of [93, 153, 195, 256, 687, 750, 795, 857]) near(at(pixel), 0.27)
  for (const [start, end] of [[1.6, 3.04], [4.5, 5.94], [18.38, 19.87], [21.39, 22.88]]) {
    const pitch = (end - start) / 6
    for (let i = 0; i < 6; i++) {
      near(front(start + pitch * (i + 0.5), 16.02).z, 0.19)
      if (i) assert.ok((front(start + pitch * i, 16.02)?.z ?? -Infinity) < 0)
    }
  }
})

test('44 Union Square: ridge, lower well, successive shoulders and notched rear', () => {
  for (const [x, d, h] of [[10, 3.2, 18.11], [12, 12, 14.14], [21, 12, 20.93], [13, 21, 17.99],
    [10, 31, 16.89], [17, 31, 20.25], [22, 31, 25.51], [14, 41, 19.37]]) near(roof(x, d).h, h)
  assert.equal(roof(24.5, 34), undefined)
  near(roof(24.5, 41).h, 19.37)
})
