import test from 'node:test'
import assert from 'node:assert/strict'
import { meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/staten-island/5013545.js'
import spec from '../../../surveys/5013545.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

const probe = meshProbe(vertices, index, detail, (p, kind) => ({ h: p.y, depth: p.z, kind }))
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

const side = (d, h) => probe([28, h, d], [-1, 0, 0])

test('Saint Paul’s: recessed rose, lancets and porch flower', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(front(6.685, 7.81).depth, 0.285)
  near(front(6.685, 8.72).depth, 0.22)
  near(front(6.685, 8.245).depth, 0.162)
  for (const x of [3.45, 9.78]) {
    near(front(x, 4.28).depth, 0.31)
    assert.equal(front(x, 4.28).kind, 9.375)
  }
  near(front(6.685, 11.95).depth, 0.33)
  for (const d of [18.36, 22.66, 3.606]) assert.equal(side(d, d < 5 ? 5.66 : 3.57).kind, 9.375)
  near(top(18.1, 3.606).h, 8.61)
})

test('Saint Paul’s: pierced rose and cusps in the west stonework', () => {
  // Look sideways from inside the recesses, behind the face of the web.
  const edge = meshProbe(vertices, index, detail, p => p.x)
  near(edge([6.685, 8.714, 0.21], [1, 0, 0]), 7.055)
  near(edge([6.685, 7.59, 0.25], [1, 0, 0]), 7.345)
  near(front(6.685, 8.28).depth, 0.162)
  for (const [axis, x, shoulder, pinch] of [[6.685, 6.995, 11.42, 11.8], [9.78, 10.04, 5.65, 5.96]]) {
    assert.equal(front(x, shoulder).kind, 9.375)
    assert.equal(front(x, pinch).kind, 0)
    assert.equal(front(axis, pinch).kind, 9.375)
  }
})

test('Saint Paul’s: rake stops and the two lower sloping caps beside the south lancets', () => {
  assert.ok(top(8.84, 0.02).h > 12.1 && top(10.88, 0.02).h > 9.6)
  for (const d of [15.96, 20.26]) {
    const wall = 12.79 + 0.013601 * d
    const inner = top(wall + 0.18, d).h, outer = top(wall + 0.6, d).h
    assert.ok(inner < 4.5 && outer > 3.9 && inner - outer > 0.39)
  }
})

test('Saint Paul’s: rising nave axis, separate rear ridge and steep cross porch', () => {
  for (const d of [2.3, 16.6, 30.2]) {
    const x = 6.68465 + 0.013601 * d
    near(top(x, d).h, 14.01375)
    near(top(x + 2.5, d).h, 14.01375 - 2.5 * 1.236376)
  }
  for (const d of [29.7, 41.3]) near(top(17.12213 + 0.004105 * d, d).h, 9.90434)
  near(top(16, 3.0585 + 0.03022 * 16).h, 7.07903)
  near(top(16, 4.0585 + 0.03022 * 16).h, 7.07903 - 1.82104)
  near(top(13.5, 29).h, 5.81)
  assert.equal(top(16, 12), undefined)
})
