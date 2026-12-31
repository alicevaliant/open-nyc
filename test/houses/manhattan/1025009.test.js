import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, rotatedPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1025009.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 1025009)
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 110, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1025009 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
  const seen = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const face = Array.from(index.subarray(i, i + 3), k => points[k].toArray().join(',')).sort().join(';')
    assert.ok(!seen.has(face), `duplicate triangle ${i / 3}`)
    seen.add(face)
  }
})

test('325 West 45th: six second-tier heads and three center pairs', () => {
  const { axes, heads, projection } = spec.fit
  for (const [i, x] of axes[2].entries()) {
    const [a,b,w] = projection.map(([l,r,t]) => (38.29+x)*l+heads[1]*r+t)
    const [u,v] = spec.sources[0].marksPx[i]
    assert.ok(Math.hypot(a/w-u,b/w-v) < 8)
    near(front(38.29+x,4.38).kind, 9.375)
  }
  for (const x of axes[1]) near(front(19.65+x,15.6).kind, 9.375)
  near(front(6,spec.fit.belt).z, 0.31)
})

test('325 West 45th: cut-back slots, canopy, roof deck and two higher levels', () => {
  near(top(5,4).y, 28.27)
  near(top(27,20).y, 31.53)
  near(top(26,8.6).y, 39.81)
  near(top(35.96,-1).y, 3.13)
  assert.equal(top(16.5,5), undefined)
  assert.equal(top(36,6).y < 3.2, true)
})

test('325 West 45th: ten rows cut into each street wing and both narrow returns', () => {
  for (const i of [0, 1, 4, 5, 8]) {
    const edge = spec.ring.slice(i)
    const [[x0,z0], [x1,z1]] = edge
    const length = Math.hypot(x1-x0, z1-z0) * TILE / 4096
    const side = i === 1 || i === 5
    const axes = side ? [0.49 * length] : spec.fit.axes[i/4]
    const hit = meshProbe(rotatedPoints(position, edge), index, detail)
    for (const y of spec.fit.sills) {
      for (const x of axes) {
        const pane = hit([x, y + 0.36, 0.6], [0, 0, -1])
        near(pane.kind, 9.375)
        near(pane.z, -0.17)
      }
      const pier = hit([1, y + 0.36, 0.6], [0, 0, -1])
      near(pier.kind, 0.125)
      near(pier.z, 0)
    }
    if (side) {
      // The plane of a painted-on light would intercept this before the jamb.
      const left = axes[0] - 0.47
      near(hit([left+0.4, 4.38, 0.32], [-1, 0, -1]).z, -0.08)
      near(hit([left+0.025, 4.38, 0.32], [0, 0, -1]).z, -0.145)
    }
  }
})

test('325 West 45th: near-sill grille has bar sides, cross rails and open gaps', () => {
  const x = spec.fit.axes[0][0], left = x - 0.59
  near(probe([left+0.07, 1.38, -0.042], [1, 0, 0]).x, left + 1.18/7 - 0.014)
  near(front(x, 1.17).z, -0.01)
  near(front(x, 1.38).z, -0.17)
  near(front(x, 2.005).z, -0.145)
})
