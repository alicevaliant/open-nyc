import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1003374.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const m = new Batch()
let selected = 0
for (const f of features(tile.building)) {
  for (const ring of f.loadGeometry()) {
    const draw = match(f, [ring], spec.bin)
    if (!draw) continue
    assert.equal(f.id, spec.feature)
    assert.equal(match(f, [ring], 0), undefined)
    selected++
    draw(m)
  }
}
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

test('1003374: one exact part with finite, noncollapsed triangles', () => {
  assert.equal(selected, 1)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

function hit(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir))
  let point
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    if (!point || ray.origin.distanceTo(p) < ray.origin.distanceTo(point)) point = p.clone()
  }
  return point
}
const front = (x, y) => hit([x, y, 5], [0, 0, -1])
const top = (x, d) => hit([x, 220, -d], [0, -1, 0]).y
const near = (actual, expected, tolerance = 0.005) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`)

test('James Street: center entry set back between fluted columns; tablets and upper lights at the sides', () => {
  near(front(11.8, 2.75).z, -0.63)
  for (const x of [9.325, 13.405]) {
    assert.ok(front(x, 2).z > 0.84)
    assert.ok(front(x, 9).z < 0.79)
  }
  for (const x of [3.165, 19.564]) {
    near(front(x + 0.38, 4).z, -0.074)
    near(front(x, 5.11).z, 0.22)
    near(front(x, 6.2).z, 0.04)
    near(front(x + 0.3, 9).z, -0.074)
    near(front(x + 0.3, 10.2).z, -0.15)
  }
  near(front(11.7, 19.1).z, 0.49)
  assert.ok(!front(10.5, 19.1))
})

test('the two measured slopes meet behind the generated center block', () => {
  for (const d of [10, 17, 26]) {
    near(top(5, d), 13.806 + 0.3026 * 5 - 0.02113 * d, 0.02)
    near(top(20, d), 20.387 - 0.29514 * 20 + 0.02968 * d, 0.02)
    near(top(11.01 + 0.085 * d, d), 17.14 + d * 0.0044, 0.02)
  }
})
