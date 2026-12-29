import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2084600.js'
import spec from '../surveys/2084600.json' with { type: 'json' }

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


test('Christ Church: street belfry, longitudinal slate ridge, crossing spire and rear facets', () => {
  for (const [x, d, h] of [[5.05, 0.4, 18.6], [5.126, 7, 12.451], [2.126, 7, 7.945],
    [8.126, 9, 7.945], [5.27, 16.3, 17.38], [-2, 16.155, 12.551], [12, 16.155, 12.551],
    [12, 20.24, 6.09], [12, 22.44, 8.94], [11.6, 1.76, 6.87], [10.3, 1.67, 8.56]]) {
    near(top(x, d).height, h)
  }
  assert.ok(top(5.5, 27).height > 8)
  assert.equal(top(6, 28.05), undefined)
  assert.equal(top(11, 7), undefined)
  assert.equal(top(-1, 7), undefined)
})

test('three-light pointed glass recessed behind tracery; separate lower pair at right', () => {
  for (const x of [4.05, 5.04, 6.03]) {
    near(front(x, 6.1).depth, 0.35)
    assert.equal(front(x, 6.1).kind, 9.375)
  }
  near(front(5.04, 8.72).depth, -0.25)
  near(front(5.536, 5).depth, 0.04)
  for (const x of [10.69, 12.03]) near(front(x, 2.91).depth, 0.2)
  near(front(8.3, 2.02).depth, -0.056)
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  assert.ok(points.every(({ z }) => z > -0.62))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(...Array.from(index.slice(i, i + 3), j => points[j])).getArea() > 0)
  }
})
