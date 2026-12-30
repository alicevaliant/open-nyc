import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024792.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1024792)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024792 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('219 West 49th Street: check eleven recesses against oblique window marks', () => {
  const { projection, openings } = spec.fit
  const marks = spec.sources[0].marksPx.sashes
  let i = 0
  for (const [sill, head, axes] of openings) {
    for (const x of axes) {
      const [, u, t, b] = marks[i++]
      const point = front(x, sill + 0.39)
      near(point.z, -0.19)
      for (const [y, v] of [[head, t], [sill, b]]) {
        if (y === head) near(front(x, y + 0.03).z, 0)
        else near(front(x, y - 0.03).z, 0.07)
        const [a, c, w] = projection.map(([p, q, r]) => p * point.x + q * y + r)
        assert.ok(Math.hypot(a / w - u, c / w - v) < 4)
      }
    }
  }
  assert.equal(i, 11)
})

test('219 West 49th Street: upper steps, low centre, diagonal rise and corner', () => {
  for (const [x, d, h] of [[8, 4, 18.86], [16, 4, 20.7], [21, 4, 22.15], [17, 16, 15.75],
    [2, 16, 19.67], [4, 21, 22.76], [15, -3, 4.41]]) near(top(x, d).y, h)
  const curve = front(22.1, 10)
  assert.ok(curve.z < -1 && curve.z > -1.2)
  near(front(12, 4.05, 7).z, 4.61)
})
