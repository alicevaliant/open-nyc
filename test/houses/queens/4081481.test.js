import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4081481.js'
import spec from '../../../surveys/4081481.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
// Local wall coordinates in metres, positive z into the building.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (15644 * TILE) / 4096
  const z = position[i + 2] - (764 * TILE) / 4096
  const span = Math.hypot(18, -23)
  points.push(new Vector3((18 * x - 23 * z) / span, position[i + 1] + 1.56, (-23 * x - 18 * z) / span))
}

function hit(x, y, z, direction) {
  const ray = new Ray(new Vector3(x, y, z), new Vector3(...direction))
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
const front = (x, y) => hit(x, y, -12, [0, 0, 1])
const top = (x, d, y = 40) => hit(x, y, d, [0, -1, 0])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.004, `${actual} vs ${expected}`)

test('Onderdonk: long gambrel and lower wing support four different stacks', () => {
  close(top(6, 6.464).y, 8.014)
  close(top(6, 4.41).y, 6.853)
  close(top(-5, 7.32).y, 6.05)
  for (const [x, d, h] of [[1, 5.03, 8.7], [0.95, 7.47, 8.75], [12.55, 5.27, 8.8], [-8.3, 7.38, 7.55]]) {
    close(top(x, d).y, h + 0.022)
  }
  assert.equal(top(-5, 3), undefined)
  assert.equal(top(6, -0.5), undefined)
})

test('Onderdonk: three recessed sashes on the northeast end and a trimmed rear opening', () => {
  for (const [d, y] of [[3.85, 4.2], [6.53, 4.28], [6.72, 6.64]]) {
    const glass = hit(16, y, d, [-1, 0, 0])
    assert.equal(glass.kind, 9.375)
    close(glass.x, 13.095)
  }
  close(front(4.7, 1.5).d, 1.5)
  close(front(4.7, 2.2).d, 1.32)
  assert.ok(index.length / 3 < 3000)
  assertTriangleAreas(points, index, 1e-9)
})

test('Onderdonk: laps turn out from the wall but stop at all three sash reveals', () => {
  const end = (d, y) => hit(16, y, d, [-1, 0, 0])
  for (const y of [4, 5.46, 6.92]) {
    const lip = end(5.5, y + 0.026).x
    assert.ok(lip - end(5.5, y).x > 0.025)
    assert.ok(lip - end(5.5, y + 0.36).x > 0.025)
  }
  for (const [d, y] of [[3.85, 4.025], [6.53, 4.025], [6.72, 6.58]])
    assert.equal(end(d, y).kind, 9.375)
})

test('Onderdonk: rear slope clears the wall; the corner pipe crosses open air below the eave', () => {
  for (const x of [1, 6, 12]) {
    // At two centimetres upslope from the wall, only the shingles should meet the ray.
    const y = 3.46 + (1.55 - 0.87 - x * 0.025) * 3.33 / 3.35
    close(front(x, y).d, 1.55)
  }
  close(hit(16, 2.42, 0.81, [-1, 0, 0]).x, 13.285)
  close(hit(16, 1.1, 1.49, [-1, 0, 0]).x, 13.285)
  assert.equal(hit(16, 2.2, 0.81, [-1, 0, 0]), undefined)
})
