import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFixture, packMatchedRing, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3057479.json' with { type: 'json' }

const { match, feature } = loadHouseFixture(spec, studiesFor)
const { position, index, detail } = packMatchedRing(match, feature, 3057479)
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

const probe = meshProbe(points, index, detail)
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 70, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

const width = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096

test('80 Hanson Place: measured deck, stepped upstand and inset South Portland glass', () => {
  assert.equal(feature.properties.render_height, 27)
  assert.equal(feature.properties.render_min_height, 0)
  assert.ok(!feature.properties.hide_3d)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite) && index.length < 36000)
  near(top(width - 6, 3).y, 26.18)
  near(top(width - 16, 6).y, 29.06)
  near(top(width - 16, 10).y, 31.05)
  for (const d of [1.6, 4.83]) {
    const p = front(width - d, 1.6)
    assert.ok(p.kind > 9.125)
    near(p.z, -0.19)
  }
  near(front(width - 3.366, 2.44).z, 0.082)
  near(front(width - 3.5, 0.66).z, 0.13)
  near(front(width - 7.52, 1.6).z, -0.135)
})

test('east wall projects onto the two openings and second blind arch in the 2008 view', () => {
  // Wall-plane only: trim projection and recess depth are estimates.
  for (const [d, h, u, v] of spec.sources[0].controls) {
    const p = points.find(p => Math.abs(p.x - (width - d)) < 0.001 && Math.abs(p.y - h) < 0.001)
    assert.ok(p)
    const ray = new Vector3(p.x - width - 2.364294, p.y - 1.496917, 3.488961)
    ray.applyAxisAngle(new Vector3(0, 1, 0), 0.930415)
    ray.applyAxisAngle(new Vector3(0, 0, 1), 0.011599)
    assert.ok(Math.hypot(480 + 974.278 * ray.x / ray.z - u, 360 - 974.278 * ray.y / ray.z - v) < 7)
  }
})

test('80 Hanson Place: recessed upper lights, brick jambs and stepped entrance frame', () => {
  // The four partial upper sashes in the 2008 view, from right to left.
  for (const d of [7.474, 10.237, 12.945, 15.545]) {
    const x = width - d
    for (const y of [4.7, 5.6]) {
      const p = front(x, y)
      assert.ok(p.kind > 9.125)
      near(p.z, -0.088)
    }
    near(front(x, 5.16).z, -0.045)
    near(front(x - 0.52, 4.7).z, -0.055)
    near(front(x - 0.7, 4.7).z, 0)
    near(probe([x, 4.7, -0.03], [-1, 0, 0]).x, x - 0.557)
  }
  // The keystone stands proud; the fan spreads towards the head.
  near(front(width - 4.827, 3.12).z, 0.05)
  near(front(width - 5.68, 2.77).z, 0.01)
  near(front(width - 5.68, 2.95).z, 0.024)
  near(front(width - 2.74, 1.6).z, -0.13)
  near(probe([width - 2.5, 1.6, -0.16], [-1, 0, 0]).x, width - 2.703)
})
