import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1035780.js'
import spec from '../surveys/1035780.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const [[x, z], [u, v]] = spec.ring
const points = []
for (let i = 0; i < position.length; i += 3) {
  const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
  const w = Math.hypot(u - x, v - z)
  points.push(new Vector3(((u - x) * a + (v - z) * b) / w, position[i + 1] + 0.68, ((v - z) * a - (u - x) * b) / w))
}
function ray(origin, direction) {
  const beam = new Ray(new Vector3(...origin), new Vector3(...direction))
  let hit, dist = Infinity
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!beam.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = p.distanceTo(beam.origin)
    if (d < dist) {
      dist = d
      hit = { ...p, kind: detail[3 * a + 2] }
    }
  }
  return hit
}
const top = (x, d) => ray([x, 160, d], [0, -1, 0])
const front = (x, y) => ray([x, y, -10], [0, 0, 1])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.006, `${a} vs ${b}`)

test('1035780: finite packed surface stays within the street-study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('450 Park Avenue: three bays on 57th, five along Park, short rows and a vent belt', () => {
  for (const x of [3.62, 10.33, 17.02]) {
    for (const y of [17, 28.4, 47.8, 63, 88.2, 93, 112.8]) {
      const p = front(x, y)
      assert.equal(p.kind, 9.375)
      close(p.z, 0.23)
    }
    assert.equal(front(x, 57.5).kind, 0)
    close(front(x, 26.3).z, 0)
    close(front(x, 19.11).z, 0.205)
  }
  for (const d of [3.79, 10.8, 17.82, 24.87, 31.88]) {
    const p = ray([-3, 81, d], [1, 0, 0])
    assert.equal(p.kind, 9.375)
    assert.ok(p.x > 0.22 && p.x < 0.26)
  }
  close(front(6.92, 17).z, 0)
  close(front(2.04, 121.9).z, -0.04)
})

test('450 Park Avenue: open well inside a high screen with four distinct mechanical tiers', () => {
  for (const [x, d, h] of [[2, 3, 124.41], [10, 0.15, 129.8], [9, 6, 129.62],
    [9, 29, 128.78], [10, 19, 131.08], [3.5, 19, 133.28]]) close(top(x, d).y, h)
  assert.equal(top(23, 29), undefined)
  assert.equal(top(-0.3, 15), undefined)
})
