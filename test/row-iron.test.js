import assert from 'node:assert/strict'
import test from 'node:test'
import { rowIron } from '../src/row-iron.js'

function collect() {
  const feet = [], lights = []
  let tris = 0
  function check(points, color, kind, light) {
    assert.ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff)
    assert.ok((kind === 0 || kind === 9) && light > 0 && light <= 2)
    for (const [x, y, z] of points) {
      assert.ok(x >= 0 && x <= 63.5 && Number.isFinite(y) && y >= -0.68)
      assert.ok(Math.abs(z) >= 2.14 && Math.abs(z) <= 4, 'keep the carriageway and fronts clear')
      if (y === -0.68) feet.push([x, z])
      if (kind === 9) {
        assert.ok(y > 1.5, 'emissive glazing belongs above the sidewalk')
        lights.push([x, z])
      }
    }
  }
  rowIron({
    length: 63.5,
    face(points, color, kind = 0, light = 1) {
      assert.ok(points.length === 3 || points.length === 4)
      check(points, color, kind, light)
      for (let i = 2; i < points.length; i++) {
        const a = points[0]
        const u = points[i - 1].map((v, j) => v - a[j]), v = points[i].map((v, j) => v - a[j])
        assert.ok(Math.hypot(
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ) > 1e-6, 'nondegenerate triangle')
        tris++
      }
    },
    box(x0, y0, z0, x1, y1, z1, color, kind = 0) {
      assert.ok(x0 < x1 && y0 < y1 && z0 < z1 && z0 * z1 > 0)
      check([[x0, y0, z0], [x1, y1, z1]], color, kind, 1)
      tris += 12
    },
  })
  return { feet, lights, tris }
}

test('the ironwork fits the sidewalks and the triangle budget', () => {
  const { feet, lights, tris } = collect()
  assert.ok(tris > 0 && tris <= 4500)
  const lamps = []
  for (const [x, z] of lights.sort(([a], [b]) => a - b)) {
    if (!lamps.length || x - lamps.at(-1)[0] > 1) lamps.push([x, z])
  }
  assert.deepEqual(lamps.map(([, z]) => Math.sign(z)), [-1, 1, -1, 1], 'four alternating lanterns')
  for (const [x, z] of lamps) {
    assert.ok(feet.some(([u, v]) => Math.hypot(x - u, z - v) < 0.25), 'anchored lamp')
  }
  for (const x of [18.97, 19.4, 19.83]) {
    assert.ok(feet.some(([u, z]) => Math.hypot(x - u, -2.45 - z) < 0.16), 'hydrant and posts')
  }
})
