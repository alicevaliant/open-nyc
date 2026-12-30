import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3001783.js'
import spec from '../../../surveys/3001783.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), points = []
// Recover distance along the Willow wall, height above sidewalk and depth
// inward from the actual packed vertices. The next two lots use different axes.
const span = Math.hypot(7, 15)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1464 * TILE / 4096, z = position[i + 2] - 4282 * TILE / 4096
  points.push(new Vector3((15 * z - 7 * x) / span, position[i + 1] + 0.68, (15 * x + 7 * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let hit, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const dist = ray.origin.distanceTo(p)
    if (dist >= nearest) continue
    nearest = dist
    hit = { h: p.y, d: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const top = (x, d) => probe([x, 18, d], [0, -1, 0])
const front = (x, h) => probe([x, h, -4], [0, 0, 1])
function near(actual, expected, tol = 0.002) {
  assert.ok(Math.abs(actual - expected) < tol, `${actual} vs ${expected}`)
}

test('157 Willow: crown flattens between the steeper pitches; separate hoods front and back', () => {
  for (const [d, h] of [[1, 10.103], [4.75, 13.108], [6.62, 13.612], [8.65, 12.874], [12, 10.174]])
    near(top(4.61, d).h, h, 0.02)
  for (const x of [2.58, 5.43]) {
    near(top(x, 1.2).h, 11.749)
    for (const dx of [-0.6, 0.6]) near(top(x + dx, 1.2).h, 11.411, 0.005)
  }
  near(top(3.69, 12).h, 11.73)
  near(top(5.83, 12).h, 11.62)
  near(top(1.33, 14.5).h, 4.715)
  assert.equal(top(3.1, 14.5), undefined)
  assert.equal(top(1.33, 15.6), undefined)
})

test('six real cuts in the brick, rounded attic glazing, dark pipe only at the 159 seam', () => {
  const glazing = new Set()
  for (const [h, xs] of [[2.84, [4.04, 6.29]], [6.29, [1.84, 4.06, 6.28]], [11.11, [2.58, 5.43]]]) {
    for (const x of xs) {
      const p = front(x, h)
      glazing.add(p.kind)
      near(p.d, h > 9 ? 0.432 : 0.193)
    }
  }
  assert.deepEqual(glazing, new Set([9.25, 9.375]))
  near(front(1.28, 3.03).d, 0.52)
  near(front(1.4, 4.31).d, 0.273)
  near(front(4.04, 3.315).d, 0.122)
  near(front(4.04, 4.49).d, -0.083)
  assert.ok(front(6.29, 2.29).d < -0.38)
  near(front(0.113, 4.04).d, 0, 0.01)
  near(front(7.38, 4.04).d, -0.17)
  near(front(3.98, 9.29).d, -0.421)
})

test('the flight reaches the threshold beside a fenced garden, with an open approach', () => {
  for (let i = 0; i < 8; i++) near(top(1.28, -0.824 - i * 0.252).h, (8 - i) * 1.43 / 8)
  assert.ok(top(2.197, -1.45).h > 1.95)
  assert.equal(top(1.28, -2.92), undefined)
  near(top(4.27, -2.92).h, 0.831)
  assert.ok(top(3.24, -1.631).h > 1)
  // The gutter projects over the back of the landing. Start below it.
  near(probe([1.28, 3, -0.4], [0, -1, 0]).h, 1.43)
})

test('inside the tapered lot; no second stack, fence across the path or degenerate triangle', () => {
  assert.ok(index.length / 3 < 7000)
  const w = span * TILE / 4096
  for (const { x, y, z: d } of points) {
    assert.ok(y > -0.61 && y < 13.64 && d > -3.04 && d < 15.54)
    if (d < 0) {
      assert.ok(x >= -0.001 && x <= w + 0.001)
      if (d < -0.58) assert.ok(y < 2.45)
      if (d < -2.72) assert.ok(x < 0.48 || x > 2.08)
    } else {
      // Sides run (31,14) and (27,12) in map coordinates.
      assert.ok(x >= -7 * d / 563 - 0.001 && x <= w - 9 * d / 489 + 0.001)
      if (d > 13.38) assert.ok(x < 2.38 && y < 4.72)
    }
  }
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
})
