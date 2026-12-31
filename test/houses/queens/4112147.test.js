import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4112147.js'
import spec from '../../../surveys/4112147.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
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

test('4112147: finite packed surface stays within the street-study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-9)
})

test('Flushing Town Hall: crossed ridges, unequal wings, porch, stair and corner pinnacle', () => {
  for (const [x, d, y] of [[8.28, 4, 17.32], [3, 13.13, 17.35], [8, 29, 9.78],
    [19, 13, 11.41], [18, 25, 13.49], [7, -2, 5.56], [7, -4, 0.929], [7, -5.7, 0.174], [0, 0, 17.68]]) {
    close(top(x, d).y, y)
  }
  assert.equal(top(8, -5.9), undefined)
})

test('Northern Boulevard: three upper lights, open porch and six double-height axes on the west', () => {
  for (const x of [1.94, 7.53, 13.55]) assert.equal(front(x, 7.37).kind, 9.375)
  assert.equal(front(2.44, 10.84).kind, 9.375)
  assert.equal(front(2.88, 10.99).kind, 0)
  for (const x of [5.53, 8.34, 11.19]) assert.ok(front(x, 2.1).z > -0.28)
  for (const d of [2.48, 6.77, 11.32, 15.39, 20.16, 24.32]) {
    for (const y of [2.31, 7.37]) assert.equal(ray([-3, y, d + 0.25], [1, 0, 0]).kind, 9.375)
  }
})

test('The cornices rise and fall across both gables, with a separate pitched moulding over the entrance window', () => {
  for (const [x, y] of [[6.1, 15.7], [7.35, 16.36], [9.4, 16.24], [10.8, 15.48]])
    close(front(x, y).z, -0.59)
  for (const [d, y] of [[15.8, 15.69], [11.56, 16.17]])
    close(ray([-3, y, d], [1, 0, 0]).x, -0.39)
  for (const [x, y] of [[5.56, 12.85], [7.98, 14.14], [10.44, 12.85]])
    close(front(x, y).z, -0.37)
})

test('Recessed twin heads and a round light behind the central hood; smaller round lights on the west', () => {
  for (const [x, y] of [[7.36, 9.92], [8.6, 9.92], [7.98, 10.84]]) {
    const hit = front(x, y)
    assert.equal(hit.kind, 9.375)
    close(hit.z, -0.25)
  }
  close(front(8.35, 10.84).z, -0.37) // rim
  close(front(8.4, 11.84).z, -0.57) // hood
  for (const d of [2.48, 6.77, 11.32, 15.39, 20.16, 24.32]) {
    for (const y of [4.21, 10.84]) {
      assert.equal(ray([-3, y, d + 0.02], [1, 0, 0]).kind, 9.375)
      assert.equal(ray([-3, y, d + 0.16], [1, 0, 0]).kind, 0)
    }
  }
})
