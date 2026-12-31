import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4113403.js'
import spec from '../../../surveys/4113403.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
const [[u, v], [s, t]] = spec.ring
const dx = s - u, dz = t - v, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - u * TILE / 4096, z = position[i + 2] - v * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.9, (dz * x - dx * z) / span))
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
const top = (x, d) => hit(x, 20, d, [0, -1, 0])
const front = (x, h) => hit(x, h, -7, [0, 0, 1])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.04, `${actual} vs ${expected}`)

test('Bowne House: bounded packed mesh without degenerate triangles', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Bowne: the ridge is forward of centre; lower east gable and transverse shed', () => {
  close(top(9, 3.83).y, 8.02)
  close(top(9, 9.25).y, 5.96)
  close(top(6.1, 4.4).y, 9.64)
  close(top(19, 6.58).y, 6.48)
  close(top(24, 6).y, 2.87)
  assert.equal(top(24, 10), undefined)
})

test('Bowne: three raised shed sashes, five lower windows, west return and porch', () => {
  for (const x of [2.5, 6.65, 11.1]) {
    close(top(x, 1 + 0.028 * x).y, 5.78)
    assert.equal(front(x, 4.2).kind, 9.375)
  }
  for (const x of [1.33, 3.46, 8.35, 11.28, 14]) assert.equal(front(x, 1.4).kind, 9.375)
  for (const d of [3.5, 6.9, 9.25]) assert.equal(hit(-2, 3.85, d, [1, 0, 0]).kind, 9.375)
  assert.ok(front(4.58, 1.8).d < -1)
  close(top(5.7, -1).y, 3.2)
})

test('Bowne: the upper six lights stand forward of the lower six inside the shake walls', () => {
  const stepped = (lower, upper, inward) => {
    assert.equal(lower.kind, 9.375)
    assert.equal(upper.kind, 9.375)
    assert.ok(inward(upper) > 0.01 && inward(lower) > inward(upper) + 0.03)
  }
  // Remove the 0.028 ridge skew before comparing to the siding planes.
  for (const x of [1.33, 3.46, 8.35, 11.28, 14]) {
    stepped(front(x, 1.35), front(x, 2.21), p => p.d - 0.028 * p.x - 0.17)
  }
  const west = (d, y) => hit(-2, y, d, [1, 0, 0])
  for (const [d, low, high] of [[3.65, 1.36, 2.16], [8.73, 1.14, 1.9],
    [3.5, 3.79, 4.71], [6.9, 3.79, 4.71], [9.25, 3.79, 4.71]]) {
    stepped(west(d, low), west(d, high), p => p.x + 0.028 * p.d)
  }
  // The small attic light is one sash, not another stepped pair.
  const left = west(3.46, 6.36), right = west(3.66, 6.74)
  assert.equal(left.kind, 9.375)
  assert.equal(right.kind, 9.375)
  assert.ok(Math.abs(left.x - right.x) < 0.01)
  assert.equal(west(3.56, 6.36).kind, 0)
})

test('Bowne: each dormer has a heavy centre stile and a single crossbar per leaf', () => {
  for (const x of [2.68, 6.83, 11.27]) {
    assert.equal(front(x, 4.16).kind, 0)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.15
      for (const y of [4.165, 4.635]) assert.equal(front(u, y).kind, 9.375)
      assert.equal(front(u, 4.394).kind, 0)
      assert.equal(front(x + sign * 0.244, 4.165).kind, 0)
    }
  }
})
