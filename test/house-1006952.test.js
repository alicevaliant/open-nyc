import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006952.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1006952))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1006952)(m)
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 90, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1006952 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Grand Street: shaft axes match the base and capital marks on the portico', () => {
  const { columns, projection } = spec.fit
  const { columnMarks } = spec.sources[0]
  for (const [i, x] of columns.entries()) {
    const [u, v, p, q] = columnMarks[i]
    for (const [y, a, b] of [[1.83, u, v], [13.3, p, q]]) {
      const [s, t, w] = projection.map(([l, m, n, d]) => l * x + m * y + n * 1.35 + d)
      assert.ok(Math.hypot(a - s / w, b - t / w) < 9)
    }
    const lower = front(x, 3.1).z
    assert.ok(lower > 1.94 && lower < 2.04)
    assert.ok(front(x, 12.2).z < lower - 0.05)
  }
  near(front(13.97, 17.35).z, 1.31)
  near(front(13.97, 15.72).z, 2.56)
  near(front(3.45, 4.8).z, 0.203)
  near(front(3.54, 4.8).kind, 9.375)
  for (let i = 0; i < 9; i++) near(probe([14, 3, 0.16 + 0.29 * i], [0, -1, 0]).y, (9 - i) * 0.18)
})

test('Grand and Elizabeth: raised square roof with an upper hip, then a lower Bowery arm', () => {
  near(top(13.73, 13.46).y, 28.225)
  near(top(13.73, 8.46).y, 28.225 - 5 * 3.225 / 8.68)
  const edge = top(13.73, 3).y
  assert.ok(edge > 21 && edge < 22)
  assert.equal(top(34, 9), undefined)
  assert.ok(Math.abs(top(40, 20).y - 15.7) < 0.01)
  assert.equal(top(14, -2.8), undefined)
})
