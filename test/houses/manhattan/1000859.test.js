import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1000859.js'
import spec from '../../../surveys/1000859.json' with { type: 'json' }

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

test('10 Hanover Square: finite packed geometry within individual study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
})

test('10 Hanover Square: upper openings and a glazed shaft recessed between stone fins', () => {
  const water = probe(0)
  near(water(9.25, 1, 2), 0.3)
  near(water(6.25, 1, 2), 0)
  near(water(0.49, 42, 2), 0.39)
  near(water(1.65, 44, 2), 0)
  near(water(1.65, 7, 2), 0.38)
  near(water(1.65, 92, 2), 0.42)
  near(water(1.65, 87.8, 2), 0.075)
  // This probe passes through the frame before meeting the skewed side wall.
  assert.ok(water(1.65, 88.5, 2) < -15)
})

test('10 Hanover Square: main deck, raised service roof and two separate upper volumes', () => {
  const water = probe(0)
  for (const [x, d, h] of [[11, 2, 86.37], [8, 8, 89.9], [22, 20, 92.76],
    [32, 20, 86.37], [39, 13, 92.73], [39, 28, 86.37]]) {
    near(water(x, 110, -d, true), h)
  }
})
