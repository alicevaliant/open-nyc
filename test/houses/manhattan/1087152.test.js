import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1087152.js'
import spec from '../../../surveys/1087152.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = -75, dz = -16, span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 2415 * TILE / 4096, z = position[i + 2] + 3863 * TILE / 4096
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

test('445 Lafayette: the terrace wraps around, but never covers, the tower', () => {
  assert.ok(position.every(Number.isFinite) && index.length <= 36000)
  for (const [x, d] of [[21, 3], [2, 15], [36, 12]]) close(top(x, d).height, 9.6)
  for (const x of [10, 21, 29]) assert.equal(top(x, 11), undefined)
  close(top(26, 0.06).height, 10.24)
  close(top(26, 0.12).height, 11.01)
})

test('445 Lafayette: observed eight mullions span glazed levels with a recessed spandrel', () => {
  for (let i = 0; i < 8; i++) {
    const x = 20.08 + 2 * i
    close(front(x, 7).depth, -0.224)
    const pane = x - 0.7
    for (const y of [1, 7]) assert.equal(front(pane, y).kind, 9.375)
    close(front(pane, 4).depth, -0.098)
    close(front(pane, 5.56).depth, -0.15)
    close(front(pane, 9).depth, -0.27)
  }
})

test('445 Lafayette: a stepped lower rail and dark shoulders frame the upper lights', () => {
  for (const x of [22.08, 30.08, 34.08]) {
    // An opaque panel and a glass light share the recessed mullion shoulder.
    for (const y of [4.6, 6.3]) {
      close(front(x - 0.1, y).depth, -0.126)
      close(front(x + 0.1, y).depth, -0.126)
    }
    const mid = x - 1
    close(front(mid, 3.42).depth, -0.14)
    close(front(mid, 3.73).depth, -0.19)
    close(front(mid, 3.86).depth, -0.112)
    close(front(mid, 4.6).depth, -0.098)
    close(front(mid, 6.3).depth, -0.035)
    close(front(mid, 8.2).depth, -0.18)
    close(front(mid, 8.32).depth, -0.26)
    close(front(mid, 8.46).depth, -0.31)
  }
})
