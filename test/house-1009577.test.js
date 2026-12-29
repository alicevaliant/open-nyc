import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1009577.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('24 West 12th Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1009577)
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

test('24 West 12th Street: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('West 12th: screen and raised center sit above lower roof, narrow return and cross-wing', () => {
  near(top(4, 1.7), 16.49)
  near(top(4, 6.18), 22.29)
  near(top(4, 9.13), 22.03)
  near(top(2, 11.38), 19.18)
  near(top(2, 14), 16.49)
  near(top(6, 19.85), 15.8)
  near(top(6, 25.6), 9.66)
  near(top(12, 28.3), 4.27)
  assert.equal(top(3, 21), undefined)
  assert.equal(top(10, 25.4), undefined)
})

test('West 12th: arched entrance, separate iron loops and nine recessed upper sashes', () => {
  near(hit(0.762, 2.48, -2).d, 0.161)
  near(hit(3.67, 2.29, -2).d, 0.044)
  near(hit(7.027, 3.72, -2).d, 0.029)
  near(top(4.21, -0.748), 5.505)
  near(top(4.21, -0.668), 4.69)
  near(top(4.21, -0.2), 17.245)
  for (const [y, centers] of [[6.55, [1.29, 4.15, 6.98]], [10.25, [1.2, 4.05, 6.938]],
    [14.115, [1.11, 3.98, 6.902]]]) {
    for (const x of centers) {
      const p = hit(x + 0.256, y, -2)
      assert.ok(p.kind > 9.125)
      near(p.d, 0.17)
    }
  }
})
