import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4112345.js'
import spec from '../../../surveys/4112345.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Local wall coordinates in metres, positive z into the building.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (32373 * TILE) / 4096
  const z = position[i + 2] - (-12090 * TILE) / 4096
  const span = Math.hypot(-44, 15)
  points.push(new Vector3((-44 * x + 15 * z) / span, position[i + 1] + 0.68, (15 * x - -44 * z) / span))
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
const front = (x, y) => hit(x, y, -1, [0, 0, 1])
const top = (x, d, y = 20) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Meeting house: unequal hip pitches and separate low west and rear caps', () => {
  for (const [x, d, h] of [[9, 7.525, 12.764], [9, 1.101, 7.35], [9, 14.117, 7.35], [5, 7, 11.57], [14, 7, 11.67], [20.4, 5, 4.52], [10, 16, 4.02]]) {
    const sample = top(x, d)
    assert.equal(sample.kind, 5)
    assert.ok(Math.abs(sample.y - h) < 0.035)
  }
  assert.equal(top(20.6, 10), undefined)
  assert.equal(top(10, 0), undefined)
})

test('Northern Boulevard: the upper singles flank three pairs; lower sashes are offset', () => {
  for (const x of [2.48, 5.49, 6.14, 9.16, 9.84, 13.04, 13.7, 16.64]) {
    const hit = front(x, 5.86)
    assert.equal(hit.kind, 9.375)
    close(hit.d, 1.105)
  }
  for (const [x, h] of [[11.94, 3.12], [12.51, 3.12], [16.14, 2.11]]) close(front(x, h).d, 1.105)
  assert.ok(front(17.33, 5.86).d < 0.94, 'open right shutter')
  assert.ok(front(9.48, 5.86).d < 1, 'central mullion')
  assert.ok(front(9.2, 2).d < 1.02, 'blind lower wall')
})

test('Northern Boulevard: short end courses and lapped boards turning the west corner', () => {
  // Dark seams near the pipe, measured down the 474 px rectified wall.
  for (const row of [16, 46, 77, 107, 136, 165, 193, 222, 251, 279, 307, 337, 367, 397, 425, 455]) {
    const y = 6.64 - row * 5.92 / 474
    assert.ok(front(18.2, y).d - front(18.2, y + 0.06).d > 0.019, `lap at row ${row}`)
  }
  const west = y => hit(22, y, 1.75, [-1, 0, 0]).x
  assert.ok(west(5.36) - west(5.3) > 0.03)
})

test('Meeting house: lower shutter frames and offset under the eave', () => {
  for (const [stile, inset] of [[15.08, 15.23], [16.76, 16.9]]) {
    const panel = front(inset, 2.45).d
    assert.ok(panel - front(stile, 2.45).d > 0.03)
    assert.ok(panel - front(inset, 2.82).d > 0.03)
  }
  close(front(18.955, 3.2).d, 0.844)
  assert.ok(Math.abs(front(18.955, 6.4).d - 0.6) < 0.02)
  close(front(18.955, 6.9).d, 0.494)
})

test('Meeting house: packed mesh stays finite and clear of the boulevard', () => {
  assert.ok(index.length / 3 < 8900)
  for (const { x, y, z } of points) {
    assert.ok(x > -0.54 && x < 21.7 && y > -1 && y < 12.77 && z > 0.37 && z < 16.62)
  }
  assertTriangleAreas(points, index, 1e-9)
})
