import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, rotatedPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1003374.json' with { type: 'json' }

const tile = loadHouseTile(spec.tile.join('-'))
const match = studiesFor(spec.tile.join(','))
const m = new Batch()
let selected = 0
for (const f of features(tile.building)) {
  for (const ring of f.loadGeometry()) {
    const draw = match(f, [ring], spec.bin)
    if (!draw) continue
    assert.equal(f.id, spec.feature)
    assert.equal(match(f, [ring], 0), undefined)
    selected++
    draw(m)
  }
}
const { position, index, detail } = m.pack()
const points = rotatedPoints(position, spec.ring)

test('1003374: one exact part with finite, noncollapsed triangles', () => {
  assert.equal(selected, 1)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9)
})

function hit(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  let point
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    if (!point || ray.origin.distanceTo(p) < ray.origin.distanceTo(point)) point = p.clone()
  }
  return point
}
const front = (x, y) => hit([x, y, 5], [0, 0, -1])
const top = (x, d) => hit([x, 220, -d], [0, -1, 0]).y
const near = (actual, expected, tolerance = 0.005) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)

test('James Street: center entry set back between fluted columns; tablets and upper lights at the sides', () => {
  near(front(11.8, 2.75).z, -0.63)
  for (const x of [9.325, 13.405]) {
    assert.ok(front(x, 2).z > 0.84)
    assert.ok(front(x, 9).z < 0.79)
  }
  for (const x of [3.165, 19.564]) {
    near(front(x + 0.38, 4).z, -0.074)
    near(front(x, 5.11).z, 0.22)
    near(front(x, 6.2).z, 0.04)
    near(front(x + 0.3, 9).z, -0.074)
    near(front(x + 0.3, 10.2).z, -0.15)
  }
  near(front(11.7, 19.1).z, 0.49)
  assert.ok(!front(10.5, 19.1))
})

test('James Street: paired transoms below five round projections on each door head', () => {
  for (const [x, wall] of [[3.165, -0.15], [11.365, -0.75], [19.564, -0.15]]) {
    const depth = (dx, y) => front(x + dx, y).z - wall
    for (const side of [-1, 1]) {
      near(depth(side * 0.6, 4), 0.076)
      near(depth(side * 0.88, 4), 0.21)
      near(depth(side * 0.88, 4.24), 0.265)
    }
    near(depth(0, 4), 0.135)
    for (let i = -2; i <= 2; i++) {
      const u = i * 0.52
      near(depth(u, 4.68), 0.263)
      assert.ok(depth(u + 0.1, 4.68) > 0.2)
      near(depth(u + 0.1, 4.78), 0.184) // clear of the circular edge
      near(depth(u + 0.2, 4.68), 0.184)
    }
  }
})

test('James Street: recessed tablets framed beneath the outer sashes', () => {
  for (const x of [3.165, 19.564]) {
    near(front(x + 0.84, 6.38).z, 0.13)
    near(front(x + 0.72, 6.38).z, 0.015)
    near(front(x + 0.71, 9.0).z, -0.005)
    near(front(x + 0.90, 9.0).z, 0.08)
  }
})

test('the two measured slopes meet behind the generated center block', () => {
  for (const d of [10, 17, 26]) {
    near(top(5, d), 13.806 + 0.3026 * 5 - 0.02113 * d, 0.02)
    near(top(20, d), 20.387 - 0.29514 * 20 + 0.02968 * d, 0.02)
    near(top(11.01 + 0.085 * d, d), 17.14 + d * 0.0044, 0.02)
  }
})
