import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2096415.js'
import spec from '../../../surveys/2096415.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 16, uz = -28, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 15030 * TILE / 4096, z = position[i + 2] + 30696 * TILE / 4096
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
const front = (x, h) => probe([x, h, -10], [0, 0, 1])
const top = (x, d) => probe([x, 50, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.02, `${v} vs ${expected}`)

test('Sacred Heart: continuous pitched nave and lower paired flank ridges', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  close(top(7.42, 30).h, 21.781)
  close(top(4, 30).h, 19.353)
  close(top(12, 30).h, 18.529)
  for (const [x, d] of [[-1.5, 23.66], [16.5, 23.97]]) close(top(x, d).h, 16.39)
  for (const [x, d] of [[-1.5, 34.18], [16.5, 34.45]]) close(top(x, d).h, 16.48)
  close(top(-6.3, 45).h, 9.33)
  close(top(16.4, 44).h, 8.2)
  assert.equal(top(3.5, 52.4), undefined)
})

test('Sacred Heart: seven lights above twin doors and the stair climbs to the measured landing', () => {
  for (let i = 0; i < 7; i++) {
    const hit = front(4.23 + (i + 0.27) * 7.1 / 7, 11.7)
    close(hit.d, 0.26)
    assert.equal(hit.kind, 9.375)
  }
  for (const x of [6.23, 9.93]) {
    close(front(x, 4.1).d, 0.49)
    close(front(x + 0.5, 4.1).d, 0.59)
    assert.ok(front(x + 1.45, 4.1).d < -0.16)
  }
  for (let i = 0; i < 17; i++) close(top(6, -1.67 - (i + 0.5) * 4.33 / 17).h, 3.1 * (1 - i / 17))
  close(top(6, -0.9).h, 3.1)
  assert.equal(top(6, -6.3), undefined)
})

test('Four drive windows sit behind the buttresses, over the stepped base', () => {
  const side = (d, h) => probe([24, h, d], [-1, 0, 0])
  for (const d of [2.51, 6.88, 11.2, 15.25]) {
    const light = side(d + 0.19, 10.9)
    assert.equal(light.kind, 9.375)
    close(light.x, 14.34)
  }
  assert.ok(side(9, 10.9).x > 15)
  assert.ok(side(12, 3).x - side(3, 3).x > 1.2)
})

test('Gable: seven pairs of level cusps and sloping tracery at the shoulders', () => {
  for (let j = -3; j <= 3; j++) {
    const x = 7.78 + j * 7.1 / 7
    for (const apex of [13.9, 15.35]) {
      close(front(x + 0.04, apex - 0.08).d, 0.118)
      close(front(x + 0.04, apex - 0.3).d, 0.26)
    }
  }
  for (const x of [5.51, 10.05]) close(front(x, 16.6).d, 0.119)
})

test('Corner shafts: three sloping stones below the paired upper setback', () => {
  for (const x of [1.85, 13.7]) {
    close(front(x, 8.8).d, -1.48)
    for (const [h, lip] of [[9.1, 1.555], [9.38, 1.402], [9.66, 1.248], [12.04, 1.095], [12.32, 0.88]]) {
      close(front(x, h + 0.04).d, -lip)
      assert.ok(front(x, h + 0.22).d > -lip + 0.14)
    }
    close(front(x, 10.1).d, -1.02)
    close(front(x, 12.8).d, -0.59)
  }
  for (const x of [0.53, 2.55, 12.7]) close(front(x, 8.8).d, 0)
})
