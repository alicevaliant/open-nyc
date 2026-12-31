import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3045224.js'
import spec from '../../../surveys/3045224.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 32, uz = -5, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 13598 * TILE / 4096, z = position[i + 2] - 6790 * TILE / 4096
  points.push(new Vector3((ux * x + uz * z) / span, position[i + 1] + 0.68, (uz * x - ux * z) / span))
}
function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { x: hit.x, h: hit.y, d: hit.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const front = (x, h) => probe([x, h, -8], [0, 0, 1])
const top = (x, d) => probe([x, 35, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('767 Putnam: steep nave between stepped-back lower roofs and the taller screen', () => {
  close(top(7.542, 10).h, 18.324)
  close(top(2, 10).h, 15.128)
  close(top(12, 10).h, 15.723)
  for (const [x, h] of [[2, 8.88], [8, 12.88], [13, 8.75]]) close(top(x, 26).h, h)
  close(top(7.33, -0.1).h, 20.77)
  close(top(0.4, -0.1).h, 18.08)
  assert.equal(top(7, 28.05), undefined)
})

test('Putnam: recessed triple round heads, grille bars, medallion, stair and sidewalk clearance', () => {
  for (const x of [5.12, 7.33, 9.54]) {
    const pane = front(x + 0.15, 12.04)
    assert.equal(pane.kind, 9.375)
    close(pane.d, 0.14)
    close(front(x + 0.64, 12.31).d, -0.18)
  }
  close(front(7.33, 6.6).d, -0.57)
  close(front(7.72, 6.62).d, -0.65)
  close(front(8.58, 6.4).d, -0.74)
  close(front(7.38, 2.8).d, -0.2)
  for (let i = 0; i < 10; i++) close(top(7.33, -2 - 0.224 * i).h, 1.758 - i * 0.1745)
  assert.equal(top(7.33, -4.33), undefined)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-8)
})

test('Putnam: paired slit reveals interrupt the six diagonal fields on each shaft', () => {
  const width = span * TILE / 4096
  for (const x of [1.69, width - 1.69]) {
    const slit = front(x, 8.5)
    assert.equal(slit.kind, 9.375)
    close(slit.d, -0.075)
    for (const side of [-1, 1]) {
      close(probe([x, 8.5, -0.18], [side, 0, 0]).x, x + side * 0.2)
      close(front(x + side * 0.31, 8.5).d, -0.29)
    }
    for (const h of [4.71, 6.24, 7.58, 9.36, 10.8, 12.26]) {
      close(front(x + 0.08, h + 0.08).d, -0.352)
      close(front(x + 0.08, h - 0.04).d, -0.34)
    }
  }
})

test('Putnam: four panes across and a smaller arch with two spokes inside each fanlight', () => {
  for (const x of [5.12, 7.33, 9.54]) {
    for (const u of [-0.56, -0.19, 0.19, 0.56]) assert.equal(front(x + u, 10.1).kind, 9.375)
    for (const side of [-1, 1]) {
      close(front(x + side * 0.375, 10.1).d, 0.06)
      close(front(x + side * 0.15, 11.8).d, 0.06)
      close(front(x + side * 0.43, 11.89).d, 0.065)
    }
  }
})
