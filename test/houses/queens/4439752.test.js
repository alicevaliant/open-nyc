import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4439752.js'
import spec from '../../../surveys/4439752.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Local wall coordinates in metres, positive z into the building.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (38392 * TILE) / 4096
  const z = position[i + 2] - (2949 * TILE) / 4096
  const span = Math.hypot(-5, -9)
  points.push(new Vector3((-5 * x - 9 * z) / span, position[i + 1] + 0.68, (-9 * x + 5 * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
  const p = new Vector3()
  let first, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    first = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return first
}
const front = (x, y) => hit(x, y, -12, [0, 0, 1])
const top = (x, d, y = 40) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.004, `${actual} vs ${expected}`)

test('St Monica’s: peaked cornice above twin pins, sloping shoulders and a lower stepped block', () => {
  for (const [x, d, h] of [[2.7, 1.6, 22.67], [0.6, 2.7, 21.055], [-3.72, 2.5, 14.05],
    [9.42, 2.5, 14.05], [2, 7, 12.55], [2.5, 22, 11.28], [5, 31, 12.11], [5, 20, 9.06]]) {
    close(top(x, d).y, h)
  }
  assert.ok(top(-2.8, 2.8).y < top(-1.1, 2.8).y)
  assert.ok(top(6.1, 2.8).y > top(7.8, 2.8).y)
})

test('Three belfry lights, deeply cut upper and lower arches, solid right shoulder', () => {
  for (const x of [1.72, 2.7, 3.68]) assert.ok(front(x, 17.44).d > 0.71)
  close(front(2.51, 18.98).d, 0.745) // angled louvre blade
  close(front(2.51, 19.03).d, 0.79)
  close(front(2.47, 8.55).d, 0.79)
  close(front(2.59, 3.31).d, 0.91)
  close(front(-1.15, 1.92).d, 2.81)
  assert.ok(front(6.9, 2.11).d < 2.58)
  close(top(2.7, -0.48).y, 1.05)
  for (let i = 0; i < 6; i++) close(top(2.7, -0.83 - 0.305 * i).y, 0.9 - 0.15 * i)
  assert.equal(top(2.7, -2.65), undefined)
})

test('The shoulder light splits below a solid head and the round brick reveals step back twice', () => {
  assert.equal(front(-1.15, 1.92).kind, 9.375)
  assert.equal(front(-1.06, 3.16).kind, 0)
  close(front(-0.92, 2.1).d, 2.749) // vertical meeting rail
  close(front(-1.15, 1.27).d, 2.742) // low cross rail
  close(front(-0.38, 2.1).d, 2.665)
  close(front(3.74, 1.65).d, 0.71) // entry step
  close(front(3.24, 7.1).d, 0.645) // tower light step
  close(front(1.5, 4.71).d, 0.533)
  close(front(1.5, 4.97).d, 0.442)
})

test('The turret recesses close in an arch before the upper tier, including on the south return', () => {
  for (const x of [-3.72, 9.42]) {
    close(front(x, 10.39).d, 2.185)
    close(front(x + 0.24, 10.39).d, 2.053) // projecting brick rim
    close(front(x, 10.52).d, 2.08)
  }
  close(hit(-10, 10.39, 2.56, [1, 0, 0]).x, -4.185)
})

test('St Monica’s: mesh is finite, nondegenerate and within the individual study budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
