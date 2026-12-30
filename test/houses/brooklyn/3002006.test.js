import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3002006.js'
import spec from '../../../surveys/3002006.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = -48, uz = -18, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (2177) * TILE / 4096, z = position[i + 2] - 4694 * TILE / 4096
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

test('Brooklyn Historical Society: four Pierrepont arches, projected portal and five recessed Clinton bays', () => {
  for (const x of [3.84, 8.71, 13.58, 19.75]) {
    const sash = front(x, 10)
    close(sash.d, 0.31)
    assert.equal(sash.kind, 9.375)
    close(front(x, 13.21).d, 0.31)
    close(front(x, 13.55).d, -0.26)
    close(front(x, 3).d, x > 18 ? -0.385 : 0.245)
  }
  const angle = Math.atan2(0.159, 26.645)
  for (const x of [4.32, 8.96, 13.6, 18.24, 22.88]) {
    const d = 26.645 - x * Math.cos(angle)
    const side = probe([-3, 10, d], [1, 0, 0])
    assert.equal(side.kind, 9.375)
    close(side.x, d * Math.tan(angle) + 0.52)
  }
})

test('Brooklyn Historical Society: four pitched planes, tower, raised stack and back notch', () => {
  for (const [x, d, h] of [[8.956, 13, 27.795], [4.956, 13, 24.267], [12.956, 13, 24.419],
    [8.956, 4.221, 23.505], [8.956, 22.897, 23.55], [18.51, 4.34, 29.53],
    [19.51, 5.34, 29.4], [22.6, 4.8, 30.98], [20, 19, 27.71]]) close(top(x, d).h, h)
  assert.equal(top(21, 26.4), undefined)
  assert.equal(top(16, 26.4).kind, 5)
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(...[0, 1, 2].map((j) => points[index[i + j]]))
    assert.ok(triangle.getArea() > 1e-8, `triangle ${i / 3}`)
  }
})
