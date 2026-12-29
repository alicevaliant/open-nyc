import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3001785.js'
import spec from '../surveys/3001785.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Relative to the actual northwest corner of 151, entry threshold at y=0.
const points = []
const span = Math.hypot(7, 17)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1496 * TILE / 4096
  const z = position[i + 2] - 4240 * TILE / 4096
  points.push(new Vector3((-7 * x + 17 * z) / span, position[i + 1] + 0.335, (17 * x + 7 * z) / span))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    hit = { y: p.y, depth: p.z, kind: detail[3 * a + 2] }
  }
  return hit
}
const top = (x, d) => probe([x, 12, d], [0, -1, 0])
const front = (x, h) => probe([x, h, -2], [0, 0, 1])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.003, `${actual} vs ${expected}`)

test('151 Willow: sloping high roof breaks to a one-story rear; no tall neighbor or street extension', () => {
  for (const x of [0.5, 4.2, 8.1]) {
    for (const d of [0.3, 6, 11.7, 11.8, 18.85]) {
      const hit = top(x, d)
      assert.equal(hit.kind, 5)
      near(hit.y, d < 11.76 ? 7.3494 - 0.05755 * d : 3.89)
    }
    assert.equal(top(x, 19.2), undefined)
    near(top(x, -0.495).y, 7.47)
  }
  assert.equal(top(-0.38, 3), undefined)
  near(top(-0.38, 18.6).y, 3.89)
})

test('four arched sash pairs have distinct recessed planes, boxes, central bars and toothed arches', () => {
  for (const x of [1.07, 3.13, 5.2, 7.23]) {
    for (const y of [4.34, 4.75, 5.17, 5.65]) {
      for (const a of [x - 0.17, x + 0.17]) {
        const hit = front(a, y)
        assert.equal(hit.kind, 9.375)
        near(hit.depth, y < 4.96 ? 0.215 : 0.16)
      }
      assert.equal(front(x, y).kind, 0)
    }
    near(front(x + 0.43, 5.82).depth, 0)
    near(front(x + 0.04, 6.14).depth, -0.063)
    near(front(x + 0.2, 4).depth, -0.335)
    near(front(x, 3.55).depth, -0.086)
    near(front(x, 6.68).depth, -0.21)
  }
  near(front(4.15, 3.55).depth, -0.086)
})

test('drive, fanlight and walk-in entry are separate from the grille and have real recesses', () => {
  for (const x of [3, 3.41, 3.82, 4.31, 4.72, 5.13]) {
    for (const h of [0.32, 0.88, 1.44, 2]) near(front(x, h).depth, 0.219)
  }
  near(front(3.75, 2.88).depth, 0.24)
  near(front(4.06, 2.88).depth, 0.19)
  near(front(2.83, 2.92).depth, 0)
  near(front(7.45, 2.6).depth, 0.32)
  near(front(7.25, 1.25).depth, 0.287)
  near(front(7.45, 0.6).depth, 0.32)
  near(front(0.88, 2.25).depth, 0.078)
  near(front(1.02, 2.25).depth, 0.21)
})

test('sloped paving, clear walking strip and setback respect the projecting north neighbor', () => {
  for (const d of [-10.35, -7.21, -3.27, -0.82]) {
    near(top(3.58, d).y, 0.345 * d / 10.4)
    near(top(7.45, d).y, 0.345 * d / 10.4 + 0.038)
    assert.equal(top(0.66, d), undefined)
  }
  assert.ok(index.length / 3 < 9500)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.02345 * Math.max(0, z) - 0.001 && x < 8.322)
    assert.ok(y > -0.916 && y < 7.471 && z >= -10.401 && z < 19.08)
    if (z < -0.521) assert.ok(x > 0.75 && x < 8.22 && y < 2.11)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
