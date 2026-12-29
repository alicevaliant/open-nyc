import assert from 'node:assert/strict'
import test from 'node:test'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3244270.js'
import spec from '../surveys/3244270.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, index, detail } = m.pack()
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

test('Two flights above three apron steps; the path beyond stays open', () => {
  for (const [z, h] of [[1.19, 3.82], [4.91, 1.87], [5.1, 1.87], [7.63, 0.57], [8.21, 0.426]]) {
    close(top(10.7, -z).h, h)
  }
  assert.equal(top(10.7, -10.5), undefined)
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-8)
  }
})
