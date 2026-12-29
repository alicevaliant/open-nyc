import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-5000494.js'
import spec from '../surveys/5000494.json' with { type: 'json' }

test('327 Westervelt is the projecting 13-edge part, not the whole 14 m map feature', () => {
  const file = new URL('../public/harbor/14-4820-6164.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  assert.equal(feature.properties.render_height, 14)
  assert.deepEqual(spec.tile, [4820, 6164])
  assert.equal(spec.bin, 5000494)
  assert.equal(spec.ring.length, 13)
  const matches = feature.loadGeometry().filter((ring) => {
    if (ring.length !== 14) return false
    return spec.ring.every(([x, z], i) => {
      const p = ring[(10 - i + 13) % 13]
      return p.x - 16384 === x && p.y + 16384 === z
    })
  })
  assert.equal(matches.length, 1)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const points = []
// Transform back to x along Westervelt, y above sidewalk, z east (inland).
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (14526 * TILE) / 4096, z = position[i + 2] - (18135 * TILE) / 4096
  const n = Math.hypot(6, 25)
  points.push(new Vector3((6 * x + 25 * z) / n, position[i + 1] + 0.68, (25 * x - 6 * z) / n))
}
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 15, d, 0, -1, 0)?.y

test('the turret and dormer rise independently of the ridge; both stacks are higher still', () => {
  near(top(2.54, -0.08), 11.6)
  near(top(6.45, 1.1), 9.68)
  near(top(4.74, 1.1), 8.477, 0.01)
  near(top(4.74, 4.78), 11.129)
  near(top(4.74, 6.8), 9.64, 0.02)
  near(top(8.19, 2.79), 12.28)
  near(top(4.85, 8.59), 11.8)
  near(top(2.91, 10.55), 9.1)
  near(top(2.91, 12.22), 6.675, 0.01)
  near(top(7.74, 11.35), 3.815)
  assert.equal(top(0.35, 12.8), undefined)
  assert.equal(top(10.15, 5.1), undefined)
})

test('curved bow has three individually recessed planes below three wider-angle turret faces', () => {
  for (const [angle, r, y, kind] of [[40, 1.365, 4.91, 9.25], [45, 1.382, 8, 9.375]]) {
    for (const i of [-1, 0, 1]) {
      const a = ((angle * i + (angle === 40 ? 10 : 8)) * Math.PI) / 180, u = Math.sin(a), v = Math.cos(a)
      const p = hit(2.54 + 2 * u, y, -0.08 - 2 * v, -u, 0, v)
      assert.equal(p.kind, kind)
      near(p.distance, 2 - r * Math.cos((angle * Math.PI) / 360) + 0.104)
    }
  }
  // At the skirt the radius follows the central arc; at the tower frieze it is flat.
  assert.ok(hit(2.54, 6.31, -2).d < hit(3.01, 6.31, -2).d - 0.068)
  near(hit(2.54, 9.14, -2).d, (hit(2.31, 9.14, -2).d + hit(2.77, 9.14, -2).d) / 2)
})

test('veranda is open between posts; shutter, transom, dormer and house lights are not decals', () => {
  near(hit(3.935, 1.55, -3).d, -2.007)
  near(hit(3.42, 1.55, -3).d, 0.12)
  for (const x of [5.04, 6.87, 8.29]) {
    const p = hit(x, 1.54, -3)
    near(p.d, -0.098)
    assert.equal(p.kind, 9.375)
  }
  near(hit(6.63, 5.23, -2).d, -0.098)
  near(hit(6, 5.23, -2).d, -0.33, 0.012)
  near(hit(6.6, 6.118, -2).d, -0.136)
  near(hit(6.51, 8.169, -2).d, -0.126)
  near(top(2.24, -2.17), 4.53)
  near(top(2.97, -4.28), 1.24)
  assert.equal(top(4, -5.1), undefined)
})

test('the gate opens onto a clear path between two planted beds', () => {
  assert.ok(top(1.39, -3.55) > 1.1)
  assert.ok(top(7.19, -3.44) > 0.5)
  for (const x of [3.3, 3.9, 4.5]) assert.equal(top(x, -3.55), undefined)
})

test('bounded yard and roof relief, no collapsed triangles after city-scale packing', () => {
  assert.ok(index.length < 8000 * 3)
  for (const { x, y, z } of points) {
    assert.ok(x > -0.15 && x < 10.54 && z > -4.48 && z < 12.99 && y > -0.49 && y < 12.29)
    if (z < -2.3) assert.ok(y < 1.42 && x > 0.06 && x < 8.8)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
