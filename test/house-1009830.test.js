import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009830.js'
import spec from '../surveys/1009830.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { index, position, detail } = mesh.pack()
const points = []
// Independent front frame from the tile: (-189,-4289) to (-192,-4295).
// Local z is depth INTO the lot; local y starts at the sidewalk.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (189 * TILE) / 4096, z = position[i + 2] + (4289 * TILE) / 4096
  points.push(new Vector3((-x - 2 * z) / Math.sqrt(5), position[i + 1] + 0.68, (z - 2 * x) / Math.sqrt(5)))
}

function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!hit || distance < hit.distance) hit = { distance, h: p.y, depth: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const down = (x, d) => cast([x, 11, d], [0, -1, 0])
const front = (x, h, d = -0.6) => cast([x, h, d], [0, 0, 1])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('75½ Bedford: seven coping runs in front of the shallow deck and central rise', () => {
  for (const [x, h] of [[0.2, 8.532], [0.6, 8.788], [1, 9.044], [1.5, 9.3], [2, 9.044], [2.4, 8.788], [2.8, 8.532]]) {
    near(down(x, 0.1).h, h)
  }
  for (const [x, d, h] of [[1.5, 1, 8.339], [1.85, 6, 8.63], [2.95, 6, 8.389], [2, 11, 8.44]]) {
    const hit = down(x, d)
    assert.equal(hit.kind, 5)
    near(hit.h, h)
  }
  assert.equal(down(0.4, 9), undefined)
})

test('the six-row ground window and both four-leaf upper grids have open brick reveals', () => {
  for (const [l, y, r, h, cols, rows, kind] of [
    [1.33, 0.815, 2.69, 2.43, 4, 6, 9.375],
    [0.52, 3.39, 2.64, 4.8, 8, 4, 9.25],
    [0.48, 5.98, 2.59, 7.47, 8, 4, 9.375],
  ]) {
    const width = (r - l - 0.08) / cols, height = (h - y - 0.096) / rows
    for (let i = 0; i < cols; i++) {
      const x = l + 0.04 + (i + 0.5) * width
      for (let j = 0; j < rows; j++) {
        const hit = front(x, y + 0.048 + (j + 0.5) * height)
        assert.equal(hit.kind, kind)
        near(hit.depth, 0.165)
        if (j) near(front(x, y + 0.048 + j * height).depth, 0.117)
      }
      if (i) assert.ok(front(x - width / 2, y + 0.2).depth < 0.13)
    }
    near(front(l + 0.3, y - 0.04).depth, -0.069)
  }
})

test('a pierced railing, single step and recessed lit doorway under the spanning stone', () => {
  near(down(0.6, -0.26).h, 0.15)
  near(front(0.6, 1.4).depth, 0.49)
  assert.equal(front(0.6, 2.28).kind, 9)
  for (const x of [0.37, 1.21, 2.41]) near(front(x, 2.57).depth, -0.076)
  assert.ok(front(0.55, 3.025).depth < -0.035)
  const x = 1.272
  assert.ok(front(x, 1.42, -1).depth > -0.01)
  near(front(x, 1.484, -1).depth, -0.83)
  assert.equal(down(1.8, -1), undefined)
})

test('the packed study stays between both party lines, including the step and hopper', () => {
  assert.ok(index.length / 3 < 6500)
  for (const { x, y, z } of points) {
    const d = Math.max(0, z)
    assert.ok(x >= d / 12 - 0.001 && x <= 3.037 + (2 * d) / 59)
    assert.ok(y >= -0.601 && y <= 9.301 && z >= -0.871 && z <= 12.23 - x / 12)
    if (z < -0.24) assert.ok(y <= 1.721)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})
