import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { liberty } from '../src/liberty.js'
import { Batch } from '../src/tiles.js'

const batch = new Batch()
liberty(batch)
const { position, detail, index } = batch.pack()
// Check against the measured center of the tile's 47 m cap and the
// southeast-facing Fort Wood axis. On approach, the torch is on our left.
const vertices = Array.from({ length: position.length / 3 }, (_, i) => {
  const p = new Vector3().fromArray(position, 3 * i)
  p.x += 3427.5
  p.z -= 2749.06
  return p.applyAxisAngle(new Vector3(0, 1, 0), (-33 * Math.PI) / 180)
})

test('Liberty sits on the pedestal with no collapsed triangles in the packed harbor mesh', () => {
  assert.ok(index.length / 3 <= 3400)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.equal(position.length, detail.length)
  assert.deepEqual(
    [Math.min(...vertices.map((p) => p.y)), Math.max(...vertices.map((p) => p.y))],
    [47, 93],
  )
  const base = vertices.filter((p) => p.y === 47)
  assert.ok(base.length >= 4 && base.every((p) => Math.abs(p.x) < 8.3 && Math.abs(p.z) < 8.3))
  for (let i = 0; i < index.length; i += 3) {
    const a = vertices[index[i]],
      b = vertices[index[i + 1]],
      c = vertices[index[i + 2]]
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    assert.ok(normal.lengthSq() > 1e-10, `degenerate triangle ${i / 3}`)
  }
})

const edges = vertices.map(() => new Set())
for (let i = 0; i < index.length; i += 3) {
  const triangle = index.subarray(i, i + 3)
  for (const a of triangle) for (const b of triangle) if (a !== b) edges[a].add(vertices[b])
}

test('seven crown rays clear the brow, and only the gilded flame shines at night', () => {
  const rays = vertices.filter(
    (p, i) =>
      p.y > 80.5 &&
      Math.hypot(p.x - 0.23, p.z) > 4 &&
      [...edges[i]].some((q) => q.y > 79 && q.y < 80.5 && Math.hypot(q.x - 0.23, q.z) < 3),
  )
  assert.equal(rays.length, 7)
  assert.equal(rays.filter((p) => p.x < 0).length, 3)
  assert.equal(rays.filter((p) => p.x > 1).length, 3)
  const lights = vertices.filter((_, i) => detail[i * 3 + 2] === 9)
  assert.ok(lights.some((p) => p.y === 93))
  assert.ok(lights.every((p) => p.y > 90 && p.x < -4 && p.z > 0))
})

test('the left hand carries the full seven-meter tablet, tipped away from the face', () => {
  const corners = vertices.filter(
    (p, i) =>
      p.x > 2 &&
      p.z > 1 &&
      [7.19, 4.14, 0.61].every((distance) =>
        [...edges[i]].some((q) => Math.abs(q.distanceTo(p) - distance) < 0.01),
      ),
  )
  assert.equal(corners.length, 8)
  const top = corners.filter((p) => p.y > 68),
    bottom = corners.filter((p) => p.y < 67)
  assert.equal(top.length, 4)
  assert.equal(bottom.length, 4)
  assert.ok(Math.max(...top.map((p) => p.x)) > Math.max(...bottom.map((p) => p.x)) + 2)
})
