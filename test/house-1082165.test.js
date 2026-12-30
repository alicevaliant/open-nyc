import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1082165.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1082165)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1082165 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Butler Library: fifteen gridded windows behind fourteen free columns match the campus elevation', () => {
  const { axes, projection, shaftPx, openingPx } = spec.fit
  const pixel = (x, y) => {
    const [u, v, w] = projection.map(([p, q, r]) => p * x + q * y + r)
    return [u / w, v / w]
  }
  assert.equal(axes.length, 15)
  for (const [i, x] of axes.entries()) {
    const pane = front(x + 0.12, 14.18)
    near(pane.z, -1.83)
    near(pane.kind, 9.25)
    assert.ok(Math.abs(pixel(pane.x - 0.12, pane.y)[0] - openingPx[i]) < 1)
    if (!i) continue
    const shaft = front((x + axes[i - 1]) / 2, 14.18)
    assert.ok(shaft.z > 0.2 && shaft.z < 0.27)
    assert.ok(Math.abs(pixel(shaft.x, shaft.y)[0] - shaftPx[i - 1]) < 1.6)
  }
})

test('Wing arches, lamps, opening and steps stand ahead of distinct stack and service roofs', () => {
  for (const x of [-4.47, 64.22]) {
    near(front(x + 0.26, 14.54).kind, 9.25)
    near(front(x + 0.26, 15.07).kind, 0)
  }
  for (const x of [26.01, 33.65]) near(front(x, 4.3).kind, 9)
  near(front(30.38, 1.85).kind, 9.25)
  for (const [x, d, y] of [[29.9, -1.36, 0.01], [29.9, -0.86, 0.16], [-6, 4, 20.79],
    [57, 4, 25.37], [63, 23, 26.12], [13, 23, 30.29], [29, 13, 33.45],
    [31, 21, 34.68], [30, 28, 35.53], [4, 28, 34.255], [30, 47, 26.7]]) near(top(x, d).y, y)
})
