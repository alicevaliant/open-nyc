import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1000043.js'
import spec from '../surveys/1000043.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x, z], [X, Z]] = spec.ring
const w = Math.hypot(X - x, Z - z), u = (X - x) / w, v = (Z - z) / w
const points = []
for (let i = 0; i < position.length; i += 3) {
  const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
  points.push(new Vector3(a * u + b * v, position[i + 1] + 0.68, b * u - a * v))
}
function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < distance) {
      result = { z: p.z, h: p.y, kind: detail[3 * a + 2] }
      distance = d
    }
  }
  return result
}
const front = (x, y) => hit([x, y, 6], [0, 0, -1])
const top = (x, d) => hit([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1 Broadway: measured outer rim leaves core, upper setback and courtyard to the map', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const x of [2, 24, 42]) near(top(x, 1.3).h, 45.46)
  near(top(-1.5, 8).h, 45.46)
  near(top(47.1, 8).h, 45.46)
  assert.equal(top(24, 8), undefined)
  assert.equal(top(27, 20), undefined)
})

test('Battery Place: six courses of recessed pairs, round heads and deep cornice', () => {
  for (const x of [3.32, 7.86, 12.54, 17.86, 22.82, 28.1, 33.5, 37.9, 42.26]) {
    for (const y of [13.1, 16.78, 20.48, 24.1, 27.83, 31.42]) {
      for (const dx of [-0.78, 0.78]) assert.equal(front(x + dx, y + 0.6).kind, 9.375)
      near(front(x, y + 0.6).z, 0.27)
    }
    assert.equal(front(x + 0.1, 39.62).kind, 9.375)
    near(front(x + 1.05, 39.88).z, 0.27)
    near(front(x, 41.69).z, 0.94)
  }
  for (const x of [26.18, 28.19, 30.20]) {
    for (const h of [0.45, 1.9, 2.55, 3.27, 4.2]) near(front(x, h).z, 0)
  }
  near(front(3.32, 6.24).z, 1.15)
  near(front(33.5, 6.24).z, 0.04)
})

test('Greenwich pairs and circular chamfer opening face out of the mapped return', () => {
  function side(i, across, y) {
    const a = spec.ring[i], b = spec.ring[(i + 1) % spec.ring.length]
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
    const U = (dx * u + dz * v) / len, V = (dz * u - dx * v) / len
    const l = ((a[0] - x) * u + (a[1] - z) * v) * TILE / 4096
    const d = ((a[1] - z) * u - (a[0] - x) * v) * TILE / 4096
    return hit([l + U * across - 2 * V, y, d + V * across + 2 * U], [V, 0, -U])
  }
  for (const axis of [4.29, 8.3, 12.53, 16.8, 20.77, 24.91]) {
    assert.equal(side(14, axis - 0.78, 24.43).kind, 9.375)
    assert.equal(side(14, axis + 0.78, 24.43).kind, 9.375)
    assert.equal(side(14, axis, 24.43).kind, 0)
  }
  assert.equal(side(15, 2.34, 38.29).kind, 9.375)
  assert.equal(side(15, 2.34, 39.31).kind, 0)
})
