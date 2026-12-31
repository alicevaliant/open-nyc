import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3329465.js'
import spec from '../../../surveys/3329465.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = -38, uz = -16, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2396 * TILE / 4096, z = position[i + 2] - 5720 * TILE / 4096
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

test('Schermerhorn: sloping nave below spherical dome, lower apse and separate west roof', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const [x, h] of [[2, 9.429], [7.48, 10.202], [12.9, 9.438]]) close(top(x, 10).h, h)
  close(top(7.5, 18.675).h, 16.441)
  close(top(7.5, 32.7).h, 8.3)
  close(top(15.7, 4.7).h, 16.76)
  assert.equal(top(8, 34.5), undefined)
})

test('Three central screens and two outer ones have circular lights above the portals', () => {
  for (const x of [2.21, 5.82, 7.5, 9.31, 12.90]) {
    for (const h of [4.69, 6.7, 7.035]) assert.equal(front(x, h).kind, 9.375)
    close(front(x, 5.19).d, 0.21)
    close(front(x, 4.41).d, -0.21)
  }
  close(front(12.58, 1.2).d, 0.3)
  close(front(7.5, 1.72).d, 2.05)
  close(front(7.5, 2.96).d, -4.52)
  assert.equal(top(7.5, -4.6), undefined)
})

test('Five broad stone hoods rise from the belt, with seven cups around a solid boss', () => {
  for (const x of [2.21, 5.82, 7.5, 9.31, 12.9]) {
    close(front(x, 7.77).d, -0.145)
    close(front(x, 7.95).d, -0.11)
    assert.equal(front(x, 8.06).kind, 0.125) // brick beyond the outer stone
  }
  close(front(7.5, 9.54).d, -0.18)
  for (let i = 0; i < 7; i++) {
    const t = i * 2 * Math.PI / 7
    const x = 7.5 + 0.46 * Math.sin(t), h = 9.54 + 0.46 * Math.cos(t)
    close(front(x, h).d, -0.04)
    close(front(x + 0.166 * Math.sin(t), h + 0.166 * Math.cos(t)).d, -0.12)
  }
  close(front(7.5, 10.48).d, -0.16)
})
