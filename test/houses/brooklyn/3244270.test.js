import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import test from 'node:test'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/brooklyn/3244270.js'
import spec from '../../../surveys/3244270.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Independently recover the frontage plane and positive inward depth in metres.
const ux = -7, uz = 48, span = Math.hypot(ux, uz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 6837 * TILE / 4096, z = position[i + 2] - 32943 * TILE / 4096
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

test('2915 Ocean Parkway: hipped roof, corner room and stack, low rear returns', () => {
  close(top(9, 2).h, 17.636)
  close(top(7, 11).h, 19.24)
  close(top(-7, 24).h, 17.34)
  close(top(-8, 29).h, 7.1)
  close(top(2, 29).h, 10.1)
  close(top(15, 8).h, 22.38)
  close(top(18.4, 6).h, 23.93)
  assert.equal(top(16.4, 13), undefined)
  assert.equal(top(4, 31), undefined)
})

test('Brighton Beach: fanlights recessed below five screens and a deep colonnade', () => {
  for (const x of [7.81, 10.78, 13.73]) {
    close(front(x + 0.1, 7).d, 0.24)
    close(front(x - 0.3, 5).d, 0.2)
    close(front(x + 0.53, 7.7).d, 0)
  }
  for (const x of [5.45, 7.89, 10.82, 13.76, 16.3]) close(front(x, 9.9).d, -0.028)
  for (const x of [5.55, 8.17, 10.905, 13.615, 16.165]) {
    const glass = front(x, 14.1)
    close(glass.d, 1.77)
    assert.equal(glass.kind, 9.375)
  }
  for (const x of [6.84, 9.5, 12.31, 14.92]) assert.ok(front(x, 13.75).d < -0.2)
})

test('Eight flaring rays above each pair of inset door lights', () => {
  for (const x of [7.81, 10.78, 13.73]) {
    // Sample a half ellipse inside the large fan, interleaving ray and background.
    for (let i = 1; i < 16; i++) {
      const t = Math.PI * i / 16
      close(front(x + 0.62 * Math.cos(t), 6.63 + 0.71 * Math.sin(t)).d, i % 2 ? 0.184 : 0.24)
    }
    for (const dx of [-0.456, 0.456]) {
      const glass = front(x + dx + 0.2, 5.87)
      assert.equal(glass.kind, 9.375)
      close(glass.d, 0.25)
      close(front(x + dx + 0.2, 5.68).d, 0.2)
    }
    close(front(x, 5.45).d, 0.149)
  }
})

test('Five gallery recesses, wider in the second and fourth bays', () => {
  for (const [i, x] of [5.55, 8.17, 10.905, 13.615, 16.165].entries()) {
    close(front(x, 12.94).d, 2.04)
    close(front(x + 0.58, 12.94).d, i % 2 ? 2.04 : 1.84)
    close(front(x, 13.3).d, 1.84)
    close(front(x, 13.8).d, 1.67)
  }
})

test('Handrails return across the top and half landing', () => {
  for (const x of [8.92, 12.64]) {
    close(probe([x, 5, -0.5], [0, -1, 0]).h, 4.851)
    close(probe([x, 3, -4.9], [0, -1, 0]).h, 2.901)
  }
})

test('Two flights above three apron steps; the path beyond stays open', () => {
  for (const [z, h] of [[1.19, 3.82], [4.91, 1.87], [5.1, 1.87], [7.63, 0.57], [8.21, 0.426]]) {
    close(top(10.7, -z).h, h)
  }
  assert.equal(top(10.7, -10.5), undefined)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-8)
})
