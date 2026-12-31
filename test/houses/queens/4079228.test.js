import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4079228.js'
import spec from '../../../surveys/4079228.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Local wall coordinates in metres, positive z into the building.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (31128 * TILE) / 4096
  const z = position[i + 2] - (1841 * TILE) / 4096
  const span = Math.hypot(-32, 5)
  points.push(new Vector3((-32 * x + 5 * z) / span, position[i + 1] + 0.68, (5 * x - -32 * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const front = (x, y) => hit(x, y, -4, [0, 0, 1])
const top = (x, d, y = 20) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Grosvenor Road: clipped head, tall chimney pots, offset back ridges and low wing', () => {
  for (const [x, d, h] of [[7.11, -0.5, 10], [7.11, 0.16, 10.65], [7.65, 8, 10.6], [13, 5.96, 10.6], [-2, 7.05, 4.56]]) {
    const sample = top(x, d)
    assert.equal(sample.kind, 5)
    close(sample.y, h)
  }
  for (const x of [9.8, 10.36]) close(top(x, 0.6).y, 11.52)
  close(top(10.1, 0.6).y, 11.23)
  assert.equal(top(-2, 3), undefined)
  assert.equal(top(4, -1.4), undefined)
})

test('Under the timbered head, tall light and small sash stand forward of the oriel and basement', () => {
  for (const [x, h, d] of [[6.81, 4.86, -0.535], [8.46, 5.58, -0.51], [6.86, 8.63, -0.51], [2.59, 4.81, 0.04], [2.65, 2.23, 0.709], [2.17, 0.32, 0.709]]) {
    const sample = front(x, h)
    assert.equal(sample.kind, 9.375, `glass at ${x},${h}`)
    close(sample.d, d)
  }
  close(front(6.31, 6.09).d, -0.535)
  close(front(6.3, 6.25).d, -0.723)
})

test('Round portal has a cut arch and a clear raised landing', () => {
  close(front(8.66, 3.15).d, -0.365)
  assert.ok(front(8.74, 3.66).d < -0.72)
  close(top(8.66, -1.32, 2).y, 1.19)
  for (let i = 0; i < 6; i++) close(top(8.66, -1.64 - 0.265 * i, 2).y, 1.02 - i * 0.17)
})

test('A projecting key with a real return caps the round entry above the nested door mouldings', () => {
  close(front(8.66, 3.9).d, -0.82)
  close(front(8.84, 3.9).d, -0.68)
  close(hit(8.66, 4.1, -0.78, [0, -1, 0]).y, 3.95)
  close(front(8.66, 3.34).d, -0.414)
  close(front(8.66, 3.41).d, -0.365)
})

test('East stack: square transoms, solid segmental head and a proud canted sill', () => {
  for (const x of [2.14, 2.72, 3.3]) {
    close(front(x, 2.99).d, 0.521)
    assert.equal(front(x, 3.13).kind, 9.375)
  }
  close(front(2.72, 3.7).d, 0.493)
  close(front(3.54, 3.7).d, 0.55)
  close(front(2.6, 4.42).d, -0.04)
  close(front(2.47, 8.47).d, 0.94)
})

test('Bunche House: packed mesh stays finite and clear of Grosvenor Road', () => {
  assert.ok(index.length / 3 < 3900)
  for (const { x, y, z } of points) {
    assert.ok(x > -3.82 && x < 14.98 && y > -1 && y < 11.53 && z > -3.14 && z < 10.07)
  }
  assertTriangleAreas(points, index, 1e-9)
})
