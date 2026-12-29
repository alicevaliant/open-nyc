import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1051699.js'
import spec from '../surveys/1051699.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Actual street edge, depth increasing toward the back.
const [[x0, z0], [x1, z1]] = spec.ring
const points = [], span = Math.hypot(x1 - x0, z1 - z0)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(((x1 - x0) * x + (z1 - z0) * z) / span, position[i + 1] + 0.68,
    ((z1 - z0) * x - (x1 - x0) * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -8], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.008, `${a} should be near ${b}`)


test('Saint Francis de Sales: long hip rises behind the cross and street pediment', () => {
  for (const [x, d, h] of [
    [11.85, -0.76, 25.37], [11.848, 1.2, 22.94], [8, 15, 25.93], [18, 15, 23.2],
    [11.05, 15, 28.08], [11.05, 7.5, 25.09], [11.05, 9.94, 28.93],
    [11.05, 21.89, 28.93], [11.05, 29.3, 20.36],
  ]) near(top(x, d).height, h)
  assert.equal(top(11.05, 30.5), undefined)
})

test('recessed nave glass between two pairs of columns and pedimented side windows', () => {
  for (const [x, y, d] of [[3.5, 12.1, 0.32], [20.31, 13.2, 0.32], [11.94, 12.26, 0.54],
    [11.94, 15.88, 0.54], [11.848, 20.57, 0.25]]) {
    near(front(x, y).depth, d)
    assert.equal(front(x, y).kind, 9.375)
  }
  for (const x of [6.604, 7.772, 15.924, 17.092]) near(front(x, 13.4).depth, -0.936)
  near(front(11.848, 10.89).depth, -1.198)
  near(front(12.45, 3.8).depth, 0.302)
  for (const sign of [-1, 1]) {
    near(front(11.848 + sign * 8.5, 5.2).depth, -1.46)
    for (let j = 0; j < 10; j++) {
      const x = 11.848 + sign * (3.29 + j * 0.282)
      near(top(x, -2.21).height, 0.195 * (10 - j))
    }
  }
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  assert.ok(points.every(({ z }) => z > -2.92))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(...Array.from(index.slice(i, i + 3), j => points[j])).getArea() > 0)
  }
})
