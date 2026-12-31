import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/brooklyn/3000575.js'
import spec from '../../../surveys/3000575.json' with { type: 'json' }

function render() {
  const mesh = new Batch()
  draw(mesh, spec)
  const { index, detail, position } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring.slice(3), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const p = position[i] - a[0] * TILE / 4096, q = position[i + 2] - a[1] * TILE / 4096
    points.push(new Vector3((p * dz - q * dx) / d, position[i + 1] + 0.68, (p * dx + q * dz) / d))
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

test('Third Avenue: stepped tower crowns, crossed ridges and the lower wing', () => {
  const hit = render()
  for (const [x, t, h] of [[2, 2, 24.43], [20.15, 4, 17.83], [11, 14.3, 18.88],
    [9, 8, 14.24], [2.1, 25.5, 20.97], [40, 27, 9.86], [36.5, 3.4, 19.10]]) {
    assert.ok(Math.abs(hit(t, 40, x, true).h - h) < 0.05, `roof at ${x},${t}`)
  }
  assert.equal(hit(12, 40, -1.6, true), undefined)
})

test('Baptist Temple: broad arched light, flanking bays and two tiers of narrow tower lights', () => {
  const hit = render()
  for (const [t, y] of [[14.2, 9.18], [14.04, 12.24], [7.02, 7.32], [2.76, 13.5], [25.49, 8.33]]) {
    assert.equal(hit(t, y, -2).kind, 9.375, `glass at ${t},${y}`)
  }
  assert.equal(hit(12.1, 2.1, -2).kind, 0)
  assert.equal(hit(14.2, 13.31, -2).kind, 0)
})

test('Nave portals: the doors and fanlights sit behind the pier and both brick arches', () => {
  const hit = render()
  const pier = hit(13.7, 2.8, -2).depth
  for (const t of [11.8, 15.6]) {
    for (const y of [1.6, 2.8, 4.38]) {
      const depth = hit(t, y, -2).depth - pier
      assert.ok(depth > 0.85 && depth < 1.15, `reveal at ${t},${y}`)
    }
    assert.ok(hit(t, 4.81, -2).depth < pier - 0.1, `projecting head at ${t}`)
  }
})

test('Near tower: eight small blind arches below the three broad ones', () => {
  const hit = render()
  for (const [y, first, pitch, count] of [[6.19, 23.82, 0.48, 8], [10.91, 24.3, 1.2, 3]]) {
    for (let i = 0; i < count; i++) {
      const t = first + pitch * i
      const recess = hit(t, y, -2).depth
      for (const side of [-1, 1]) {
        assert.ok(recess - hit(t + side * pitch / 2, y, -2).depth > 0.14, `corbel at ${t},${y}`)
      }
    }
  }
})
