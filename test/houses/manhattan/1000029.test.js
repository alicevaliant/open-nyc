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

test('Broadway: silver sill steps out between two bands of independently shaded lights', () => {
  const pitch = span * TILE / 4096 / 65
  const bay = (i, y) => front((i + 0.5) * pitch, y)
  // At image u≈408 the range v≈647–651 straddles the first sill.
  close(bay(32, 59.85).d, 0)
  close(bay(32, 60.0).d, -0.065)
  close(bay(32, 60.25).d, -0.12)
  assert.equal(bay(32, 60.4).kind, 9.375)
  // Dark at u≈615–642 even near the head, then two teal lights in shadow.
  for (const i of [48, 49, 50]) assert.equal(bay(i, 61.7).kind, 9.375)
  for (const i of [55, 56]) {
    close(bay(i, 61.05).d, 0.048)
    assert.equal(bay(i, 60.5).kind, 9.375)
  }
  // Six near-full second-row lights bounded by much shorter green patches.
  for (let i = 29; i <= 34; i++) close(bay(i, 57.1).d, 0.048)
  for (const i of [28, 35]) assert.equal(bay(i, 57.1).kind, 9.375)
})

test('Broadway: inferred curtain retains both dark and green lights below the crop', () => {
  const pitch = span * TILE / 4096 / 65
  // Check the appearance, not a particular inferred state at a given bay.
  const kinds = new Set()
  for (let i = 0; i < 65; i++) kinds.add(front((i + 0.5) * pitch, 7.9).kind)
  assert.ok(kinds.has(9.375) && kinds.has(0))
})
