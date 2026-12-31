import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4438077.js'
import spec from '../../../surveys/4438077.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
const points = []
// Metres from the first corner; depth increases into the lot.
const u = 9, v = 28, span = Math.hypot(u, v)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (36045 * TILE) / 4096
  const z = position[i + 2] - (-18202 * TILE) / 4096
  points.push(new Vector3((u * x + v * z) / span, position[i + 1] + 0.68, (v * x - u * z) / span))
}

function hit(x, y, d, direction) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(...direction))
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
const front = (x, y) => hit(x, y, -10, [0, 0, 1])
const top = (x, d) => hit(x, 80, d, [0, -1, 0])
const close = (actual, expected, tol = 0.003) => assert.ok(Math.abs(actual - expected) < tol, `${actual} vs ${expected}`)

test('14-63 Clintonville Street, Queens: packed mesh and triangle budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9)
})

test('Clintonville: nave and cross vault, apse and lower onion profile', () => {
  for (const [x,d,y] of [[6.663, 4, 14.44], [4.12, 6.5, 13.79], [12.6, 15.24, 14.43], [7, 27.05, 8.2]]) {
    const mark = top(x, d)
    close(mark.y, y, 0.09)
    assert.equal(mark.kind, 5)
  }
  close(top(6.875 + 3.75, 15.183).y, 20.66, 0.05)
  close(top(6.875, 15.183).y, 28.83)
  close(top(6.73, -2.74).y, 1.08)
  assert.equal(top(6, -5.7), undefined)
})

const south = (d, y) => hit(20, y, d, [-1, 0, 0])

test('The two round-ended south lights and separate doors project off the transept and west corner', () => {
  for (const d of [14.13, 16.45]) {
    const center = south(d, 8)
    assert.equal(center.kind, 9.375)
    close(center.x, 13.8)
    assert.equal(south(d, 10.63).kind, 9.375)
    assert.notEqual(south(d, 11.27).kind, 9.375)
  }
  assert.notEqual(south(15.46, 8).kind, 9.375)
  close(south(15.15, 2.75).x, 13.895)
  close(south(1.32, 2.75).x, 13.445)
  close(front(6.5, 2.75).d, -0.135)
})

test('Three hanging scallops above the lights, blind panels beside them', () => {
  for (const [d, y] of [[13.17, 11.19], [15.43, 11.04], [17.69, 10.89]]) {
    close(south(d, y + 0.2).x, 13.79) // inset field
    close(south(d, y).x, 13.88) // curved lip
    close(south(d, y - 0.2).x, 13.76) // plain spandrel
  }
  for (const [center, rim] of [[11.98, 12.99], [18.92, 17.89]]) {
    close(south(center, 8).x, 13.79)
    close(south(rim, 8).x, 13.88)
  }
})

test('Silver sheets flare towards the drip, with raised seams and staggered laps', () => {
  close(south(3.86, 3.15).x, 13.25, 0.02)
  close(south(3.86, 8.9).x, 12.04, 0.02)
  for (const d of [3.45, 4.27, 5.09, 9.19]) {
    assert.ok(south(d, 6.15).x > south(d + 0.2, 6.15).x + 0.03)
  }
  // Same two heights straddle a lap only in the first sheet.
  assert.ok(south(3.86, 4.38).x > south(3.86, 4.25).x)
  assert.ok(south(4.68, 4.38).x < south(4.68, 4.25).x)
})
