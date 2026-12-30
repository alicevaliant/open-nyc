import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1043992.js'
import spec from '../../../surveys/1043992.json' with { type: 'json' }

function probe() {
  const batch = new Batch()
  draw(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1], length = Math.hypot(u, v)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const local = new Vector3((x * u + z * v) / length, position[i + 1] + 0.68, (z * u - x * v) / length)
    points.push(local)
    local.toArray(position, i)
  }
  function front(x, y) {
    const ray = new Ray(new Vector3(x, y, 7), new Vector3(0, 0, -1)), hit = new Vector3()
    let z = -Infinity, kind
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2]
      if (ray.intersectTriangle(points[a], points[b], points[c], false, hit) && hit.z > z) {
        z = hit.z
        kind = detail[3 * a + 2]
      }
    }
    return [Math.round(z * 1000) / 1000, kind]
  }
  return { roof: indexSurface(position, index), front }
}

test('235 East 73rd: stepped shoulders, central shaft and open side courts', () => {
  const { roof } = probe()
  for (const [x, d, y] of [[2, 5, 27.45], [7, 0.7, 33.32], [7, 11, 36.5], [22, 22, 33.24],
    [11, 12, 40.09], [15, 6, 47.24], [16, 12, 42.83]]) {
    assert.ok(Math.abs(roof(x, -d) - y) < 0.02, `roof at ${x},${d}`)
  }
  assert.equal(roof(2, -15, -1), -1)
  assert.equal(roof(29, -13, -1), -1)
})

test('235 East 73rd: lantern, recessed glazing and canopy clear of the entry', () => {
  const { front } = probe()
  assert.deepEqual(front(13.63, 2.77), [0.61, 9.25])
  assert.deepEqual(front(14.76, 1.43), [-0.509, 9.375])
  assert.deepEqual(front(15.48, 2.79), [3.76, 0])
  assert.deepEqual(front(11.22, 1.43), [-0.55, 9.375])
  assert.deepEqual(front(18.35, 4.06), [-0.17, 9.375])
  assert.deepEqual(front(21.31, 1.92), [0.01, 0])
})
