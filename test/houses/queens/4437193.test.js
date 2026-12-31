import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4437193.js'
import spec from '../../../surveys/4437193.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = []
const dx = 79, dz = -11, length = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 25267 * TILE / 4096, z = position[i + 2] + 10712 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / length, position[i + 1] + 0.68, (dz * x - dx * z) / length))
}

function hit(x, y, d, toward) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(...toward))
  const p = new Vector3()
  let near = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.subarray(i, i + 3)
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const t = p.distanceTo(ray.origin)
    if (t >= near) continue
    near = t
    result = { x: p.x, y: p.y, d: p.z, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d, y = 18) => hit(x, y, d, [0, -1, 0])
const front = (x, y) => hit(x, y, -5, [0, 0, 1])
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 0.002, `${value} v ${expected}`)

test('Northern Boulevard: sloping reading room, blade and low rear decks', () => {
  for (const [x, d, h] of [[2, 4, 9.175], [2, 12.1, 12.21], [20, 7, 11.3268], [30, 7, 12.1717],
    [7, 9, 11.14], [22, 20, 5.36], [31, 20, 7.51], [19, -1.1, 9.09]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, h)
  }
  assert.equal(top(7, 18), undefined)
})

test('two punched elevations and the tapering copper screen have distinct depths', () => {
  for (const [x, y] of [[1.61, 7], [3.2, 7], [5.74, 7], [8.7, 7], [4.76, 2.11], [7.25, 2.88], [8.86, 3.56]]) {
    const pane = front(x, y)
    assert.ok(pane.kind > 9.125)
    close(pane.d, 0.155)
  }
  for (const d of [2.22, 5.94, 8.38]) assert.ok(hit(-3, 7, d, [1, 0, 0]).kind > 9.125)
  close(front(10.24, 4.64).d, -1.96)
  assert.ok(front(10.24, 8.43).d > -0.03)
  close(top(7.52, -0.64, 2).y, 0.3932)
  close(top(12.33, -0.64, 2).y, 0.69)
})

test('100th Street: a low light between bands, recessed blade slot and narrowing screen return', () => {
  const west = (y, d) => hit(-3, y, d, [1, 0, 0])
  const light = west(2.04, 8.07)
  assert.ok(light.kind > 9.125)
  for (const depth of [7.48, 8.65]) assert.ok(west(2.04, depth).x < light.x - 0.12)
  close(west(1.5, 12).x, -1.45)
  for (const [y, d] of [[1.5, 11.38], [1.5, 12.91], [3.25, 12]]) close(west(y, d).x, -1.66)
  // Near the soffit the fold projects farther west than the wall joint.
  const run = y => west(y, -0.1).x - west(y, -1.85).x
  assert.ok(run(4.4) > 0.6)
  assert.ok(run(8.9) < 0.15)
})

test('the shaded transoms sit behind the lower ribbon of glass', () => {
  for (const x of [18.6, 21.2, 23.8, 26.3, 28.8, 31.4]) {
    const upper = front(x, 3.46), lower = front(x, 2.61)
    assert.ok(upper.kind > 9.125 && lower.kind > 9.125)
    assert.ok(upper.d > lower.d + 0.08)
    assert.ok(front(x, 3.06).d < lower.d)
  }
})

test('mesh is finite, nondegenerate and stays close to the facade at street level', () => {
  assert.ok(index.length / 3 < 6000)
  for (const { x, y, z } of points) {
    assert.ok(y > -0.66 && y < 14 && x > -1.7 && x < 36.2 && z > -2 && z < 28.85)
    if (y < 3) assert.ok(z > -1.81)
  }
  assertTriangleAreas(points, index, 1e-9)
})
