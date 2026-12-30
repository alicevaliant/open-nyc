import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1006311.js'
import spec from '../../../surveys/1006311.json' with { type: 'json' }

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

test('126 Second Avenue: two roof pitches, raised strips and rear step', () => {
  const { roof } = probe()
  for (const [d, y] of [[2, 10.88], [13, 10.96], [16, 10.44], [18, 10.91], [24, 10.96],
    [27, 10.087], [29, 10.94], [33, 10.95], [37, 10.33], [40, 5.35]]) {
    assert.ok(Math.abs(roof(3.4, -d) - y) < 0.015, `roof at ${d}`)
  }
  assert.equal(roof(0.5, -40, -1), -1)
  assert.ok(Math.abs(roof(5, -31) - 11.52) < 0.02)
})

test('126 Second Avenue: three inset round heads, low doors and projecting canopy', () => {
  const { front } = probe()
  for (const x of [1.88, 4.02, 6.16]) {
    assert.deepEqual(front(x, 7.45), [-0.35, 9.375])
    assert.deepEqual(front(x, 8.87), [-0.39, 0])
    assert.deepEqual(front(x, 9.56), [0.23, 0])
  }
  assert.deepEqual(front(3.55, 1.64), [-0.82, 9.375])
  assert.deepEqual(front(3.55, 3.6), [5.06, 0])
})
