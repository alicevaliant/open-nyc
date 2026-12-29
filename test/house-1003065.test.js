import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003065.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Odd Fellows Hall: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1003065)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('Odd Fellows Hall: two joined façades remain inside the packed study budget', () => {
  assert.ok(index.length <= 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -5.74 && x < 24.99 && y > -1.21 && y < 33.53 && z > -0.84 && z < 31.97)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Odd Fellows Hall: sloping roof, two raised blocks and an open party-wall notch', () => {
  near(top(11.4, 7), 29.86)
  near(top(4, 12), 29.2014)
  near(top(19, 12), 29.1836)
  near(top(14, 16), 33.52)
  near(top(9.5, 21), 31.9)
  assert.equal(top(16, 25), undefined)
  assert.equal(top(14, 23.5), undefined)
  for (const x of [5.44, 9.39, 13.33, 17.43]) near(top(x, 0.15), 30.53)
  // One metre out from Centre Street: over the upper landing, then beyond it.
  near(top(23.9, 13.5), 24.663)
  assert.equal(top(24.45, 13.5), undefined)
})

test('Odd Fellows Hall: five sash axes, inset transoms, pilasters and pedimented dormers', () => {
  for (const x of [2.58, 7.26, 11.51, 15.45, 19.99]) {
    for (const h of [10.3, 16.5, 22.01, 25.598]) {
      const pane = hit(x + 0.127, h, -2)
      near(pane.d, h > 24 ? 0.038 : 0.203)
      near(pane.kind, 9.375)
    }
    near(hit(x, 27.13, -2).d, -0.225)
  }
  near(hit(6.81, 1.5, -1).d, 0.41)
  near(hit(10.16, 1.5, -1).d, 0.232)
  near(hit(8.86, 15, -1).d, -0.348)
})
