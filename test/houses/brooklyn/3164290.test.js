import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3164290.js'
import spec from '../../../surveys/3164290.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = 17, uz = 14, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (-2273) * TILE / 4096, z = position[i + 2] - 23703 * TILE / 4096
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
const front = (x, h) => probe([x, h, -6], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const close = (v, expected) => assert.ok(Math.abs(v - expected) < 0.003, `${v} vs ${expected}`)

test('Saitta House: higher transverse roof interrupts the front-to-back ridge', () => {
  for (const [x, d, h] of [[5.091, 3, 13.061], [5.091, 16, 13.061], [3.091, 2, 10.715],
    [5.091, 9.261, 13.675], [-1, 9.261, 13.675], [11.6, 7.261, 11.227]]) {
    close(top(x, d).h, h)
    assert.equal(top(x, d).kind, 5)
  }
  assert.equal(top(-1, 2), undefined)
  assert.equal(top(11, 16), undefined)
})

test('Saitta House: triple attic sash, right leaded bank, paired entrance lights and projecting porch', () => {
  for (const j of [-1, 0, 1]) {
    const attic = front(5.091 + j * 0.91, 9.1)
    close(attic.d, -0.27)
    assert.equal(attic.kind, 9.375)
    assert.equal(front(7.26 + j * 0.795, 5.23).kind, 9.375)
  }
  for (const x of [4.79, 5.41]) close(front(x, 2.3).d, -0.09)
  close(top(5.09, -2.4).h, 5.42)
  close(top(5.09, -4.6).h, 1.13 / 8)
  assert.equal(top(5.09, -5), undefined)
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(...[0, 1, 2].map((j) => points[index[i + j]]))
    assert.ok(triangle.getArea() > 1e-8, `triangle ${i / 3}`)
  }
})
