import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1063403.json' with { type: 'json' }

const [tx, ty] = spec.tile
const tile = loadHouseTile(`${tx}-${ty}`)
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => match(feature, [ring], 1063403))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1063403)(m)
const { position, index, detail } = m.pack()
const points = inwardPoints(position, spec.ring)

const hit = meshProbe(points, index, detail, (p, kind) => ({ x: p.x, y: p.y, depth: p.z, kind }))
const front = (x, h) => hit([x, h, -4], [0, 0, 1])
const top = (x, z) => hit([x, 90, z], [0, -1, 0])
function near(actual, target, tolerance = 0.003) {
  assert.ok(Math.abs(actual - target) < tolerance, `${actual} vs ${target}`)
}

test('710 West 168th Street: projecting canopy, three entrance stacks and stair-stepped skyline', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
  near(top(6.6, 4).y, 32.36)
  near(top(6.6, 0.16).y, 33.4)
  near(top(6.6, 11).y, 45.86)
  near(top(6.6, 15).y, 58.17)
  near(top(6.6, 26).y, 49.97)
  near(top(6.6, 42).y, 58.21)
  near(top(18, 26).y, 7.31)
  near(top(6.6, -4.2).y, 3.89)
  assert.equal(top(6.6, -5.2), undefined)
  near(front(6.6, 2.1).depth, -0.12)
  for (const x of [4.16, 6.6, 9.04]) {
    for (let i = 0; i < 8; i++) {
      const y = 5.22 + i*3.52
      near(front(x, y).depth, -0.071)
      near(front(x, y).kind, 9.375)
    }
  }
  const [a,b,c,d,e,f,g,h] = spec.fit.projection
  for (const [x,y,px,py] of spec.sources[0].marks) {
    const w = g*x + h*y + 1
    assert.ok(Math.hypot((a*x+b*y+c)/w-px, (d*x+e*y+f)/w-py) < 6)
  }
})

test('710 West 168th Street: recessed channels wrap to the return and stepped stone frames the portal', () => {
  for (const x of [4.16, 6.6, 9.04]) {
    // The 1.09 m channel includes the frame. Both folds and sashes sit inside it.
    for (const y of [5.22, 7.23, 30.1]) {
      near(front(x-0.57, y).depth, -0.23)
      near(front(x+0.57, y).depth, -0.23)
      assert.ok(front(x+0.51, y).depth > -0.14)
    }
    near(front(x, 6.77).depth, -0.13)
    near(front(x, 6.886).depth, -0.05)
  }
  const side = (d) => hit([15, 5.22, d], [-1, 0, 0])
  for (const d of [1.72, 4.09, 6.46]) {
    near(side(d).x, 11.671)
    near(side(d).kind, 9.375)
    near(side(d+0.6).x, 11.83)
  }
  for (const sign of [-1, 1]) {
    const portal = (dx, y = 2.1) => front(6.6+sign*dx, y).depth
    near(portal(0.7), -0.15)
    near(portal(0.84), -0.26)
    near(portal(1.32), -0.43)
    near(portal(1.32, 0.15), -0.5)
    near(portal(2.44), -0.101)
  }
})
