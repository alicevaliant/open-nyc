import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000866.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1000866)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1000866 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Old Slip: ten fully visible bays match the control photograph, plus the cropped bay', () => {
  const { projection: H, axes, upper, spring, radius } = spec.fit
  const project = (x, y) => {
    const [a, b, w] = H.map(([l, r, t]) => x * l + y * r + t)
    return [a / w, b / w]
  }
  for (const [i, [u, v, b, t, y, q, z]] of spec.sources[0].marksPx.entries()) {
    const x = axes[i + 1]
    for (const [Y, X, h] of [[v, u, upper[1][1]], [b, u, upper[1][0]], [t, u, upper[0][1]],
      [y, u, upper[0][0]], [z, q, spring + radius]]) {
      const [s, p] = project(x, h)
      assert.ok(Math.hypot(s - X, p - Y) < 7.5)
    }
  }
  assert.equal(axes.length, 11)
  for (const x of axes) {
    for (const [y] of upper) {
      const pane = front(x - 0.31, y + 0.55)
      near(pane.z, -0.25)
      near(pane.kind, 9.375)
    }
    near(front(x + 0.31, 8.04).kind, 9.375)
    assert.notEqual(front(x + 0.31, 8.39).kind, 9.375)
  }
})

test('Old Slip: two distinct gate spandrels, projecting portico, measured hip ends and ridge', () => {
  for (const i of [2, 8]) near(front(spec.fit.axes[i], 5.48).z, -0.028)
  const x = spec.fit.axes[5]
  near(front(x + 0.18, 5.26).z, 1.53)
  near(front(x + 0.21, 1.91).z, -0.42)
  assert.ok(points.every(v => v.z < 1.83 && v.y > -0.5))
  for (const [u, d] of [[2, 4], [18, 3], [25, 4.99], [34, 8], [49, 5]]) {
    near(top(u, d).y, Math.min(...spec.fit.planes.map(([a, b, c]) => a + b * u + c * d)))
  }
})
