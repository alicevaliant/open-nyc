import test from 'node:test'
import assert from 'node:assert/strict'
import { packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001233.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const { position, index, detail } = packMatchedRing(match, feature, 1001233)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1001233 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Vesey: 40 packed opening corners reproduce the fitted preview controls', () => {
  const { axes, projection, tiers } = spec.fit
  for (const [j, marks] of spec.sources[0].marksPx.entries()) {
    const [sill, head, width] = tiers[Math.min(2, j)]
    for (const [i, x] of axes.entries()) {
      const entry = !j && i === 2
      for (const side of [0, 1]) {
        const u = x + (side - 0.5) * (entry ? 2.63 : width)
        const v = entry ? 3.843 : j === 3 ? sill : head
        const p = points.find(p => Math.hypot(p.x - u, p.y - v, p.z) < 0.001)
        assert.ok(p, `missing jamb at ${u}, ${v}`)
        const [a, b, w] = projection.map(([l, r, k]) => p.x * l + p.y * r + k)
        const mark = marks[i]
        assert.ok(Math.hypot(a / w - mark[side * 2], b / w - mark[side * 2 + 1]) < 6, `control ${i},${j}`)
      }
    }
  }
})

test('Vesey: deep door, fifteen openings, iron guards, lantern and solid cornice', () => {
  for (const [i, x] of spec.fit.axes.entries()) {
    near(front(x + 0.188, 2.12).z, i === 2 ? -1.24 : -0.34)
    near(front(x + 0.188, 7.13).z, -0.34)
    near(front(x + 0.188, 13.62).z, -0.34)
    near(front(x, 6.208).z, 0.486)
    near(front(x, 17.325).z, 1.097)
    assert.ok(front(x, 10.99).z > 0.03)
  }
  assert.ok(front(11.29, 4.56).z > 1.18)
})

test('Vesey: pitched apron, shoulder, two lowered sides, rear deck and well', () => {
  assert.ok(top(11, 3).y > 23.31 && top(11, 3).y < 23.42)
  near(top(11, 8).y, 26.745)
  near(top(21, 11).y, 29.455)
  near(top(11, 16).y, 26.805)
  near(top(2, 16).y, 19.025)
  near(top(20, 16).y, 18.78)
  near(top(10, 23).y, 22.555)
  near(top(10, 27).y, 6.675)
  assert.equal(top(10, 31), undefined)
})
