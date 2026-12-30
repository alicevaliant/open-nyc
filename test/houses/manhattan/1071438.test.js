import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1071438.js'
import spec from '../../../surveys/1071438.json' with { type: 'json' }

function render(side = 0) {
  const mesh = new Batch()
  draw(mesh, spec)
  const { index, detail, position } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring.slice(side), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz)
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

test('461 Fifth: seven paired rows and three continuous glazed corner faces', () => {
  for (const side of [0, 6]) {
    const cast = render(side)
    for (const y of [11, 15, 19, 23, 27, 31, 34]) {
      for (const offset of [-0.62, 0.62]) {
        const hit = cast(11.035 + offset, y, -4)
        assert.equal(hit.kind, 9.375)
        assert.ok(Math.abs(hit.depth - 0.217) < 0.003)
      }
      assert.equal(cast(11.035, y, -4).kind, 0)
    }
    if (side === 0) {
      for (const [center, width] of [[3.963, 5.18], [18.069, 7.5]]) {
        for (const offset of [-0.49, 0, 0.49]) {
          for (const y of [0.2, 2, 4.38]) {
            assert.ok(Math.abs(cast(center + offset * width, y, -4).depth) < 0.002)
          }
        }
      }
    } else assert.equal(cast(19.9, 4.1, -4).kind, 9.375)
    assert.equal(cast(19.9, 4.84, -4).kind, 0)
    assert.equal(cast(11.62, 9.3, -4).kind, 0)
  }
  for (const side of [2, 3, 4]) {
    const cast = render(side)
    assert.equal(cast(0.6, 19, -1).kind, 9.375)
    assert.equal(cast(0.6, 20.9, -1).kind, 0)
  }
})

test('461 Fifth: deck below parapet and no duplicated tower or filled rear cutout', () => {
  const cast = render()
  for (const [x, d, y] of [[6, 2, 36.39], [26, 16, 36.39], [10, 16, 36.39],
    [8, 0.16, 37.59], [28.1, 19, 37.59], [13, 31, 36.39]]) {
    assert.ok(Math.abs(cast(x, 120, d, true).h - y) < 0.02)
  }
  assert.equal(cast(18, 120, 32, true), undefined)
})
