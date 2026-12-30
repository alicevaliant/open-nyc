import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3385667.js'
import spec from '../../../surveys/3385667.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = -225, dz = 33, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 4304 * TILE / 4096, z = position[i + 2] - 30648 * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / span, position[i + 1] + 0.68, (x * dz - z * dx) / span))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), hit = new Vector3()
  let result, best = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, hit)) continue
    const distance = hit.distanceTo(ray.origin)
    if (distance >= best) continue
    best = distance
    result = { depth: hit.z, height: hit.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => probe([x, 30, d], [0, -1, 0])
const front = (x, y) => probe([x, y, -6], [0, 0, 1])
const close = (v, target) => assert.ok(Math.abs(v - target) < 0.006, `${v} vs ${target}`)

test('64 Avenue X: low wing, broken roof pitch, raised center and rear opening', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  close(top(-12, 10).height, 8.37)
  close(top(12, 1).height, 12.56)
  close(top(12, 3).height, 14.87)
  close(top(12, 9.4).height, 16.66)
  close(top(34, 6.4).height, 19.28)
  close(top(49, 11).height, 20.06)
  assert.equal(top(50, 18), undefined)
  close(top(8, 24).height, 5.27)
})

test('64 Avenue X: three bands of lights and a deeply recessed, open-front entry', () => {
  for (const y of [1.4, 5.35, 9]) {
    const window = front(60.38, y)
    assert.equal(window.kind, 9.375)
    close(window.depth, -0.04)
  }
  close(front(60.38, 7.4).depth, 0)
  close(front(47.2, 9).depth, 1.82)
  close(front(49.16, 9).depth, 0.1)
  close(front(51.2, 8).depth, 1.86)
  close(front(49.02, 2).depth, -4.25)
  close(front(51.2, 2).depth, 1.82)
  close(top(51, -4.1).height, 5.2)
  close(top(51, -2).height, 4.6)
})
