import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1043976.js'
import spec from '../../../surveys/1043976.json' with { type: 'json' }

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

test('220 East 73rd: lower middle cornice, flanking steps and tall central shaft', () => {
  const cast = render()
  for (const [x, d, h] of [[1.7, 4, 27.73], [15.3, 0.66, 27.73], [6, 0.66, 33.85], [24, 0.66, 33.85],
    [6, 3, 36.78], [16, 17, 36.78], [14, 22, 33.81], [10, 7, 41.32], [15, 6, 47.37], [13, 3.14, 49.56]]) {
    assert.ok(Math.abs(cast(x, 55, d, true).h - h) < 0.04, `roof at ${x},${d}`)
  }
  assert.equal(cast(1.8, 55, 13.1, true), undefined)
  assert.equal(cast(29.6, 55, 13.1, true), undefined)
})

test('220 East 73rd: tripartite lights, inset entry and projecting canopy', () => {
  const cast = render()
  for (const x of [22.08, 22.83, 23.58]) {
    const p = cast(x, 4.37, -4)
    assert.equal(p.kind, 9.375)
    assert.ok(Math.abs(p.depth - 0.21) < 0.004)
  }
  assert.equal(cast(22.29, 4.37, -4).kind, 0)
  assert.equal(cast(25.65, 31.8, -4).kind, 9.375)
  assert.ok(Math.abs(cast(15.11, 1.48, -4).depth - 0.52) < 0.004)
  assert.ok(Math.abs(cast(15.11, 2.9, -4).depth + 2.81) < 0.004)
})
