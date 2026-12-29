import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1057095.js'
import spec from '../surveys/1057095.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-42, -22)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (5867 * TILE) / 4096
  const z = position[i + 2] + (20728 * TILE) / 4096
  points.push(new Vector3((-42 * x - 22 * z) / span, position[i + 1] + 0.68, (-22 * x + 42 * z) / span))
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
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('318 West 100th Street: finite pack within the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

test('318 West 100th: five deep bays above four lower windows and a paired-column entrance', () => {
  for (const x of [3.1, 7, 10.8, 14.4, 18.2]) {
    for (const y of [9, 12.4, 16, 19, 22.4, 26.8]) {
      const pane = front(x, y)
      assert.equal(pane.kind, 9.375)
      near(pane.depth, 0.18)
    }
  }
  for (const x of [3, 7, 14.4, 18.2]) near(front(x, 1.5).depth, 0.18)
  near(front(10.35, 1.7).depth, 0.41)
  for (const x of [8.54, 9.13, 12.3, 12.89]) near(front(x, 2.5).depth, -1.397)
  near(front(10.6, 4.75).depth, -1.8)
  near(front(5.8, 8.17).depth, -0.51)
  near(front(3.04, 14.3).depth, -0.146)
})

test('318 West 100th: front parapet, two roof caps, light courts and rear wing', () => {
  near(top(4, 0.2).height, 28.78)
  near(top(4, 3).height, 27.5)
  near(top(11, 3).height, 30.3)
  near(top(10.98, 8).height, 34.61)
  near(top(14.08, 13.91).height, 36.45)
  for (const x of [3, 19]) {
    assert.equal(top(x, 11), undefined)
    near(top(x, 23).height, 27.5)
  }
  assert.equal(top(10.1, -1.9), undefined)
})
