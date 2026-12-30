import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1031371.js'
import spec from '../../../surveys/1031371.json' with { type: 'json' }

const { index, position, detail } = packHouse(draw, spec)
function probe(edge) {
  const [a, b] = spec.ring.slice(edge, edge + 2)
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    points.push(new Vector3((x * dx + z * dz) / span, position[i + 1] + 0.68, (z * dx - x * dz) / span))
  }
  return (x, h, z, down = false) => {
    const dir = down ? new Vector3(0, -1, 0) : new Vector3(0, 0, -1)
    const ray = new Ray(new Vector3(x, h, z), dir), p = new Vector3()
    let nearest = -Infinity
    for (let i = 0; i < index.length; i += 3) {
      if (ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) {
        nearest = Math.max(nearest, down ? p.y : p.z)
      }
    }
    return nearest
  }
}
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)
}

test('257 Central Park West: finite packed geometry within individual study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('257 Central Park West: low inner court between high decks and two raised blocks', () => {
  const cast = probe(0)
  for (const [x, d, h] of [[10, 4, 43.1], [25, 19, 43.1], [8, 24, 4.47], [10, 33, 43.1],
    [13, 9, 45.71], [18, 31, 49.32]]) near(cast(x, 60, -d, true), h)
})

test('257 Central Park West: deep keyed windows, 86th Street canopy and recessed doorway', () => {
  const park = probe(0), side = probe(1)
  for (const x of [7.8, 15.75, 24.1]) near(park(x, 23, 2), -0.152)
  near(park(22, 23, 2), 0)
  near(park(23.91, 24.84, 2), 0.12)
  near(side(21.6, 1.52, 4), -0.412)
  near(side(21, 3.36, 4), 3.1)
  near(side(16.55, 23.1, 4), -0.152)
})
