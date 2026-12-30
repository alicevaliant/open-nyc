import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { wallPlan } from '../../../src/facades.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1000029.js'
import spec from '../../../surveys/1000029.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[ax, az], [bx, bz]] = spec.ring
const span = Math.hypot(bx - ax, bz - az)
const u = (bx - ax) / span, v = (bz - az) / span
const pts = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - ax * TILE / 4096, z = position[i+2] - az * TILE / 4096
  pts.push(new Vector3(x * u + z * v, position[i+1] + 0.68, x * v - z * u))
}

const hit = meshProbe(pts, index, detail, (p, kind) => ({ d: p.z, h: p.y, kind }))
const front = (x, y) => hit([x, y, -6], [0, 0, 1])
const top = (x, d) => hit([x, 90, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`)

test('2 Broadway: packed mesh is finite within the individual budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(pts, index, 1e-9)
})

test('Broadway podium: surveyed cap, no second tower or filled court', () => {
  for (const [x, d] of [[2, 4], [52, 3], [46, 20], [83, 45], [49, 70]]) {
    const sample = top(x, d)
    assert.equal(sample.kind, 5)
    close(sample.h, 64.1)
  }
  assert.equal(top(26, 45), undefined)
  assert.equal(top(80, 70), undefined)
})

test('Broadway: upper lights, deeper central fins, street-level shop wall preserved', () => {
  const step = span * TILE / 4096 / 65
  close(front(25 * step, 62.2).d, -0.225)
  close(front(41 * step, 62.2).d, -0.14)
  close(front(30.5 * step, 62.5).d, 0)
  assert.equal(front(28.5 * step, 60.55).kind, 9.375)
  close(front(0.5 * step, 61.63).d, 0.048)
  close(front(1.5 * step, 61.63).d, 0.09)
  const shop = wallPlan(span * TILE / 4096, 65, 1, 12, 32, 1958, undefined, 'retail')
  assert.equal(front(20, 2.5).kind, shop.code)
  close(front(20, 2.5).d, 0)
})
