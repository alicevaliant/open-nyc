import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4113540.js'
import spec from '../../../surveys/4113540.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = 23, dz = -8, length = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 34998 * TILE / 4096, z = position[i + 2] + 12464 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / length, position[i + 1] + 0.68, (dz * x - dx * z) / length))
}

function hit(x, y, d, toward) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(...toward))
  const p = new Vector3()
  let near = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.subarray(i, i + 3)
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const t = p.distanceTo(ray.origin)
    if (t >= near) continue
    near = t
    result = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d, y = 18) => hit(x, y, d, [0, -1, 0])
const front = (x, y) => hit(x, y, -5, [0, 0, 1])
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 0.002, `${value} v ${expected}`)

test('38th Avenue: front gable, deck, cross wing, rear ridge and low side bay', () => {
  for (const [x, d, h] of [[2.632, 3.7, 9.007], [6.9, 1.2, 7.273], [9.62, 5.668, 8.682],
    [7.736, 9.8, 8.693], [13.18, 5.58, 4.57]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, h)
  }
  assert.ok(top(9.3, 2.6).y > top(9.3, 0.3).y + 0.54)
  assert.equal(top(1, 12), undefined)
  assert.equal(top(13.2, 1.9), undefined)
})

test('diamond bay projects past the shuttered sash and the glazed porch', () => {
  for (const [x, y] of [[5.837, 2.633], [6.532, 2.633], [6.96, 6.31], [8.065, 2.54], [9.862, 2.54]]) {
    assert.ok(front(x, y).kind > 9.125)
  }
  assert.ok(front(2.49, 2.39).d < -0.83)
  assert.ok(front(2.11, 5.86).d < -0.166)
  close(front(2.57, 5.66).d, -0.058)
  close(front(6.192, 2.117).d, -0.229)
})

test('the gable has one uninterrupted light with a high rail and a thinner lower bar', () => {
  for (const y of [5.74, 6.02, 6.55]) {
    assert.ok(front(2.678, y).kind > 9.125)
  }
  close(front(2.678, 6.32).d, -0.161)
  close(front(2.678, 5.97).d, -0.107)
})

test('two shutters fold around each bay corner, leaving the middle diamonds inset', () => {
  for (const [side, corner, inner] of [[1.7, 1.9, 2.08], [3.26, 3.1, 2.88]]) {
    const fold = front(corner, 3.19)
    assert.ok(fold.d < -0.98)
    assert.ok(front(side, 3.19).d > fold.d + 0.1)
    assert.ok(front(side, 3.19).d < -0.82)
    assert.ok(front(inner, 3.19).d < -0.94)
  }
  assert.ok(front(2.48, 3.19).kind > 9.125)
  close(front(2.48, 3.19).d, -0.856)
})

test('platform, stone treads and lamps leave the pedestrian strip clear', () => {
  close(top(6.178, -0.681).y, 1.437)
  for (let i = 0; i < 7; i++) close(top(6.178, -1.22 - i * 0.283).y, 1.437 * (7 - i) / 8)
  close(top(7.65, -3.124).y, 2.841)
  assert.ok(points.every(p => p.z > -3.24))
})

test('the Voelker Orth trim is finite and within budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})
