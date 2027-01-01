import test from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { locationLabel, streetNames } from '../../../src/wayfinding.js'
import { loadHouseTile, packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1034203.js'
import spec from '../../../surveys/1034203.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 70, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('44 West 44th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('44 West 44th Street: the first edge faces 43rd, opposite the address side', () => {
  const tile = loadHouseTile(spec.tile.join('-'))
  const streets = streetNames(tile, ...spec.tile)
  const side = (i) => {
    const [a, b] = spec.ring.slice(i, i + 2)
    const unit = TILE / 4096
    const x = (a[0] + b[0]) / 2 * unit, z = (a[1] + b[1]) / 2 * unit
    return locationLabel([streets], { x, z })
  }
  assert.equal(side(0), 'West 43rd Street')
  assert.equal(side(8), 'West 44th Street')
})

test('44 West 44th Street: stepped cornice, two decks, rooftop masses and open notch', () => {
  for (const [x, d, h] of [[7, 1, 39.1], [7, 1.8, 41.65], [4, 8, 42.47], [13, 52, 42.375],
    [6, 17, 53.11], [2.6, 30, 47.195]]) near(roof(x, d).h, h)
  assert.equal(roof(12, 31), undefined)
})

test('44 West 44th Street: columned entry, recessed triple middle tier, arched gallery', () => {
  near(front(7.48, 1.71).z, -0.88)
  near(front(6.05, 2.3).z, 0.451)
  assert.ok(front(7.69, 8.94).z > 0.74)
  for (let i = 0; i < 7; i++) {
    for (const x of [1.86, 3.7, 6.13, 7.69, 9.25, 11.72, 13.55]) {
      // The carved central crest hides the bottom of the first tier.
      const hit = front(x, i === 0 ? 10.51 : 9.18 + 3.08 * i)
      near(hit.z, x > 5 && x < 10 ? -1.4 : -0.21)
      assert.equal(hit.kind, 9.375)
    }
  }
  near(front(7.55, 34.58).z, -0.21)
  near(front(7.55, 35.21).z, 0)
})
