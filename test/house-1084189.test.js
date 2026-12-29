import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1084189.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1084189))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1084189)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 1.78, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1084189: finite, non-degenerate packed triangles under the study budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Morris-Jumel: free-standing shafts, open central passage and six treads', () => {
  for (const x of [0.385, 3.253, 6.776, 9.466]) {
    const p = front(x, 4)
    near(p.z, -0.236 + 0.24 - 0.044 * (4 - 1.971) / 5.5)
  }
  for (let i = 0; i < 6; i++) {
    const p = probe([5, 2, 0.205 + 0.262 * i], [0, -1, 0])
    near(p.y, 1.23 * (6 - i) / 7 + 0.004)
  }
  assert.ok(front(5, 2.36).z < -2)
  near(front(5, 4.74).z, -1.184)
  near(front(4.85, 8.7).z, 0.212)
  // Probe the wall from behind the row of columns.
  for (const x of [-1.8, 0.6, 8.79, 11.2]) for (const h of [2.5, 6.36]) {
    assert.equal(front(x, h, -1.3).kind, 9.375)
  }
})

test('Morris-Jumel: crossing gable, hipped roof walk, two stacks and stepped rear wing', () => {
  near(top(4.739, 1).y, 10.539)
  near(top(-2.3, 6).y, 8.29 + 1.68 * 0.436)
  near(top(4.7, 8.21).y, 11.313)
  near(top(-0.45, 8.7).y, 13)
  near(top(12.1, 6.24).y, 12.9)
  near(top(4.5, 16.43).y, 8.74)
  near(top(4.5, 20.46).y, 10.52)
  assert.equal(top(0, 18), undefined)
})

test('Morris-Jumel: the south sash schedule projects back onto all sixteen photo marks', () => {
  const [a, b, c, d, e, f, g, h] = spec.fit.homography
  function check(x, y, u, v) {
    const w = g * x + h * y + 1
    const error = Math.hypot((a * x + b * y + c) / w - u, (d * x + e * y + f) / w - v)
    assert.ok(error < 6, `missed ${u}, ${v} by ${error}`)
  }
  for (const [row, marks] of spec.sources[0].openingsPx.entries()) {
    const [y, head, width] = spec.fit.rows[row]
    for (const [bay, [l, t, r, bottom]] of marks.entries()) {
      const x = spec.fit.axes[bay]
      check(x - width / 2, head, l, t)
      check(x + width / 2, y, r, bottom)
    }
  }
})
