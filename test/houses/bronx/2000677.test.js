import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/bronx/2000677.js'
import spec from '../../../surveys/2000677.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(vertices, index, detail, (p, kind) => ({ x: p.x, h: p.y, depth: p.z, kind }))
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('2792 Third Avenue: five recesses below the clerestory', () => {
  for (const x of [7.82,11.87,15.85,19.98,23.85]) {
    const hit = front(x+0.14, 4.6)
    near(hit.depth, 0.34)
    assert.equal(hit.kind, 9.375)
    near(front(x-1.31, 6.12).depth, 0)
    assert.ok(front(x+0.16, 7.45).depth > 0.24)
    assert.ok(front(x, 7.97).depth < 0)
    near(front(x, 14.4).depth, 0.37)
  }
})

test('East 147th: paired recesses stop at the relief, only the far lower bay is glazed', () => {
  for (const x of [3.34, 27.78]) {
    near(front(x, 7.2).depth, 0.24)
    near(front(x - 0.68, 7.2).depth, 0)
    near(front(x, 6.35).depth, 0)
    assert.ok(front(x, 5.85).depth < -0.1)
    const low = front(x + 0.15, 3.4)
    near(low.depth, x === 3.34 ? 0.24 : 0.32)
    assert.equal(low.kind, x === 3.34 ? 0 : 9.375)
    // From inside the opening, the jamb should close before the next pilaster.
    near(probe([x, 7.2, 0.1], [1, 0, 0]).x, x + 0.63)
  }
})

test('The six tiers below each fanlight sit behind a raised inner arch and its posts', () => {
  for (const x of spec.fit.east.centers) {
    near(front(x, 6.46 + 0.63).depth, 0.19)
    near(front(x + 0.62, 5.1).depth, 0.19)
    // The center spoke stops at the inner arch. The outer fan splits off axis.
    near(front(x, 6.46 + 0.47).depth, 0.28)
    assert.equal(front(x, 6.46 + 0.81).kind, 9.375)
    assert.equal(front(x + 0.14, 5.79).kind, 9.375)
    for (let i = 1; i < 6; i++) {
      const y = 1.83 + i * 0.72
      near(front(x + 0.14, y).depth, 0.25)
      assert.equal(front(x + 0.14, y - 0.36).kind, 9.375)
    }
  }
})

test('2792 Third Avenue: separate lower roof, clerestory and two rear masses', () => {
  for (const [x,d,h] of [[1,5,12.1],[8,8,16.46],[15,18,12.1],[18.1,18.5,16.4],
    [19.5,16.2,19.98],[23,18,18.68],[28.8,13.7,12.1]]) near(top(x,d).h,h)
  assert.equal(top(-2.3,1), undefined)
})

test('2792 Third Avenue: the entrance spans the diagonal, not either street grid', () => {
  const u = 2.825296 / 4.999073, v = -4.124128 / 4.999073
  function portal(y) {
    const hit = probe([-2.825296 + 2.5*u + 3*v, y, 4.124128 + 2.5*v - 3*u], [-v,0,u])
    return (hit.depth - 4.124128 - 2.5*v) / u
  }
  near(portal(1.17), 0.21)
  near(portal(2.89), -0.06)
  near(portal(3.95), -0.35)
  near(portal(4.71), -0.39)
})

test('The packed study is finite and stays within the individual mesh limit', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(vertices, index, 1e-9, 'degenerate triangle')
})
