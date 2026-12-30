import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1033929.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1033929)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('Riverside skyline: low rear, setback wing and raised central roof', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(top(5, 6).y, 49.04)
  near(top(6, 20).y, 43.32)
  near(top(18, 12).y, 53.29)
  near(top(17, -0.4).y, 43.64)
  near(front(2.12, 22.41).z, -0.2)
  near(front(2.12, 11.79).z, 0.284)
  near(front(2.1, 14.53).z, 0.16)
  near(top(-2, 18).y, 4.18)
})

// Map the packed, recessed window centers back onto the wall planes. These
// are alignment controls, not a second survey of the hidden bays.
test('corner: unequal bay spacing on the two streets and the narrow secondary openings', () => {
  const marks = spec.sources[0].controlsPx
  const north = [5.467215, 1.357306, 29, -5.984139, -8.76952, 539, -0.01167134, 0.00596858]
  const west = [17.324296, 2.671421, 294, 12.481463, -13.492954, 553, 0.02480031, 0.01129746]
  for (const [matrix, target] of [[north, marks.West86MidRow], [west, marks.RiversideMidRow]]) {
    const corner = spec.ring[0], end = spec.ring.at(-1)
    const w = Math.hypot(end[0] - corner[0], end[1] - corner[1]) * TILE / 4096
    const glass = points.flatMap(({ x, y, z }, i) => {
      if (detail[3 * i + 2] < 9.125 || Math.abs(y - 23.91) > 0.003) return []
      if (matrix === west) return Math.abs(z + 0.2) < 0.003 ? [x] : []
      return x < 0.4 && z < -1 ? [w + (z * 29.763 + x * 0.32) / w] : []
    }).sort((x, y) => x - y)
    assert.equal(glass.length, matrix === north ? 18 : 24)
    const [a, b, c, d, e, f, g, h] = matrix
    for (const [i, [u, v]] of target.entries()) {
      const x = (glass[2 * i] + glass[2 * i + 1]) / 2, y = 22.89
      const s = g * x + h * y + 1
      assert.ok(Math.hypot((a * x + b * y + c) / s - u, (d * x + e * y + f) / s - v) < 5)
    }
  }
})
