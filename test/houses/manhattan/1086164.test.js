import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1086164.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1086164))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1086164)(m)
const { position, index, detail } = m.pack()
const a = spec.ring[0], b = spec.ring[4]
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 5) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 155, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1086164 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('The folded elevation keeps the independent right storefront on its original plane', () => {
  near(front(15.984, 2).z, -0.118)
  for (const x of [2, 7, 11]) assert.equal(front(x, 2).kind, 9.375)
  assert.ok(front(7, 2).z < front(11, 2).z - 1.6)
  near(front(8, 8.7).z, 1.22)
})

test('Aqua bands, white prow and tapering glass on the recessed shaft', () => {
  const { strips, projection } = spec.fit
  for (const [i, [u, marks, first, pitch]] of strips.entries()) {
    const x = [3.29, 12.14, 17.23][i]
    for (const [j, v] of marks.entries()) {
      const y = first + pitch * j
      const hit = front(x, y + 1)
      assert.equal(hit.kind, 9.375)
      assert.equal(front(x, y - 0.06).kind, 0)
      const [r, t, w] = projection.map(([a, b, c, d]) => a * x + b * y - c * hit.z + d)
      assert.ok(Math.abs(r / w - u) < 4 && Math.abs(t / w - v) < 6)
    }
  }
  assert.ok(front(7.0, 68).z < -6.85)
  assert.equal(front(7.0, 82).kind, 9.375)
  assert.ok(front(7.0, 82).z > front(7.0, 68).z)
})

test('Seven three-part west ribbons, paired prow slits and shaft lights have lined recesses', () => {
  const recess = (x, sill, head, depth) => {
    const wall = front(x, sill - 0.05)
    const pane = front(x, sill + 1)
    assert.equal(pane.kind, 9.375)
    near(wall.z - pane.z, depth)
    const inside = [x, sill + 1, (wall.z + pane.z) / 2]
    near(probe(inside, [0, -1, 0]).y, sill)
    near(probe(inside, [0, 1, 0]).y, head)
  }
  for (let i = 0; i < 7; i++) {
    const y = 11.47 + i * 3.98
    for (const x of [1.5, 2.8, 4.1]) recess(x, y, y + 2.05, 0.12)
    for (const x of [2.14, 3.49]) assert.equal(front(x, y + 1).kind, 0)
  }
  for (const x of [10.5, 12.2, 14.1]) recess(x, 10.43, 13.11, 0.17)
  assert.equal(front(13.35, 12).kind, 0) // bright corner before the return
  recess(17.23, 64.74, 67.7, 0.17)
})

test('The cornice shades the sail and narrows before the white tip', () => {
  const up = (x, d) => probe([x, 96, -d], [0, 1, 0])
  near(up(1, 6.1).y, 97.2)
  near(up(14, 7.25).y, 97.2)
  assert.equal(up(14, 7), undefined)
  assert.equal(up(17, 7.42), undefined)
})

test('Three steps in front of the 98 m setback and separate higher roof masses', () => {
  for (const [x, d, h] of [[1, 3, 37.6], [8, 5, 41.49], [14, 4, 44.43],
    [1, 12, 98], [7, 12, 101.11], [7, 17, 102.96], [7, 26, 101.09]]) near(top(x, d).y, h)
})
