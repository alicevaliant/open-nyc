import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4079979.js'
import spec from '../../../surveys/4079979.json' with { type: 'json' }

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

test('119-17 Union Turnpike: packed mesh is finite within the individual budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  assertTriangleAreas(pts, index, 1e-9)
})

test('Union Turnpike: distinct school and hall ridges, rear wings and open courts', () => {
  for (const [x, d, h] of [
    [10, 4.91, 8.15], [11, 1.5, 6.687], [50, 9.1, 13.13], [50, 2, 10.432],
    [-7, 5, 8.43], [-5, 21, 7.66], [4, 24, 8.28], [18, 18, 7.26],
  ]) {
    const sample = top(x, d)
    assert.equal(sample.kind, x > 9 && d < 12 ? 0 : 5)
    close(sample.h, h)
  }
  assert.equal(top(11, 18), undefined)
  assert.equal(top(26, 20), undefined)
})

test('Ten tall sash in two recesses, radial glass and open lantern', () => {
  for (const x of [7.34,9.24,10.32,11.67,13.18,19.84,21.36,22.72,23.93,25.64]) {
    const sample = front(x, 3.67)
    assert.equal(sample.kind, 9.375, `${x}`)
    assert.ok(sample.d > 0.54)
  }
  assert.ok(front(16.68,4.57).d < -0.42)
  close(top(16.55,4.72).h,10.14)
  assert.equal(front(16.55,9.19),undefined)
})

test('The roof runs out over both recessed sash banks to the white cornice', () => {
  for (const i of [2, 6]) {
    const local = outwardPoints(position, spec.ring.slice(i, i+2))
    const probe = meshProbe(local, index, detail)
    const height = z => probe([3, 9, z], [0, -1, 0]).y
    assert.ok(height(0.15) > height(0.6) && height(0.6) > height(1.15))
    close(height(1.29), 6.01)
  }
})

test('Both blind arches and the paired glazed doors sit behind their masonry faces', () => {
  // Distinct normals for the three projections. Probe around the photo axes,
  // not through the adjacent piers or high sills.
  function wall(i, axis) {
    const local = outwardPoints(position, spec.ring.slice(i, i+2))
    const probe = meshProbe(local, index, detail)
    return (x, h) => probe([axis+x, h, 2], [0, 0, -1])
  }
  for (const sample of [wall(0, 3.135), wall(8, 3.178)]) {
    const brick = sample(0.74, 3.45).z
    assert.ok(sample(0, 3.45).z < brick - 0.15)
    assert.ok(sample(0, 4.21).z < brick - 0.15)
    assert.ok(sample(0.43, 3.45).z > brick)
  }
  const door = wall(4, 2.522)
  for (const side of [-1, 1]) {
    const leaf = door(side*0.4, 3)
    assert.equal(leaf.kind, 9.375)
    assert.ok(leaf.z < door(side*1.5, 3).z - 0.1)
    assert.ok(door(side*0.4, 4.1).z > door(side*0.93, 3).z)
  }
})
