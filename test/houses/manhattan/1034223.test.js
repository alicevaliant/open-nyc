import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1034223.js'
import spec from '../../../surveys/1034223.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = []
const origin = spec.ring[0], end = spec.ring[1]
const dx = end[0] - origin[0], dz = end[1] - origin[1], span = Math.hypot(dx, dz)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - origin[0] * TILE / 4096, z = position[i + 2] - origin[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / span, position[i + 1] + 0.68, (z * dx - x * dz) / span))
}
function probe(x, y, z, down = false) {
  const ray = new Ray(new Vector3(x, y, z), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1))
  const hit = new Vector3()
  let value = -Infinity
  for (let i = 0; i < index.length; i += 3) {
    if (ray.intersectTriangle(points[index[i]], points[index[i+1]], points[index[i+2]], false, hit)) {
      value = Math.max(value, down ? hit.y : hit.z)
    }
  }
  return value
}
const top = (x, depth) => probe(x, 60, -depth, true)
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} expected ${b}`)

test('27 West 44th: three separate front roof levels and a recessed tall block behind the entrance', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (const [x, d, h] of [[29, 3, 14.55], [33, 11, 14.55], [29, 33, 33.4],
    [20, 3, 31.73], [5, 4, 33.05], [3, 14, 39.46], [20, 41, 41.54],
    [11, 37, 29.24], [12, 54, 29.57], [12, 59, 21.81]]) close(top(x, d), h)
  assert.equal(top(3, 31), -Infinity)
  assert.equal(top(30.42, -1.85), -Infinity)
  assert.ok(top(30.48, -0.19) > 16.6)
})

test('Door canopy clears the pavement and the tall lights sit behind rails and four turned shafts', () => {
  const front = (x, y) => probe(30.42 + x, y, 4)
  close(front(0.45, 1.65), 0.14)
  close(front(0.45, 2.52), 1.76)
  close(front(0.26, 5.61), 1.14)
  close(front(0.26, 6.05), -0.19)
  for (const x of [-3.34, -1.76, 1.77, 3.39]) assert.ok(front(x, 6.12) > 0.79)
  for (const x of [-5.52, 6.01]) close(front(x, 6.12), -0.19)
  close(front(0, 12.48), 0.36)
})
