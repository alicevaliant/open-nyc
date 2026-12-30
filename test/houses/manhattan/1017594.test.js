import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1017594.js'
import spec from '../../../surveys/1017594.json' with { type: 'json' }

function render() {
  const mesh = new Batch()
  draw(mesh, spec)
  const { index, detail, position } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const p = position[i] - a[0] * TILE / 4096, q = position[i + 2] - a[1] * TILE / 4096
    points.push(new Vector3((p * dx + q * dz) / d, position[i + 1] + 0.68, (p * dz - q * dx) / d))
  }
  return (x, y, depth, vertical = false) => {
    const ray = new Ray(new Vector3(x, y, depth), vertical ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
    const hit = new Vector3()
    let best, min = Infinity
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2]
      if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
      const distance = ray.origin.distanceTo(hit)
      if (distance < min) {
        best = { kind: detail[a * 3 + 2], h: hit.y, depth: hit.z }
        min = distance
      }
    }
    return best
  }
}

test('27 East 39th: deep six-bay sash, four guards and a walled court open to the gate', () => {
  const cast = render()
  for (const x of [1.7, 4.39, 6.59, 8.81, 11.01, 13.71]) {
    const p = cast(x, 13, -4)
    assert.equal(p.kind, 9.375)
    assert.ok(Math.abs(p.depth - 0.243) < 0.002)
    assert.equal(cast(x, 12.27, -4).kind, 0)
    if (x > 2 && x < 13) {
      assert.ok(cast(x, 4.68, -4).depth < -0.1)
      assert.ok(cast(x, 7.28, -4).depth < -0.08)
    }
  }
  assert.ok(cast(4.36, 0.7, -4).depth < -2.36)
  assert.equal(cast(6.32, 0.7, -4).kind, 9.375)
})

test('27 East 39th: parapet and two high clusters distinct from deck and separate map returns', () => {
  const cast = render()
  for (const [x, d, h] of [[1.7, 4, 17.48], [8.2, 0.13, 19.18], [1.7, 6, 21.75],
    [8.1, 12, 21.61], [4.3, -2.4, 1.12]]) {
    assert.ok(Math.abs(cast(x, 25, d, true).h - h) < 0.03)
  }
  for (const x of [2.7, 6.3, 12.9]) assert.equal(cast(x, 25, -1.7, true), undefined)
})
