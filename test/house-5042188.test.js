import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-5042188.js'
import spec from '../surveys/5042188.json' with { type: 'json' }

test('Alice Austen House identifies just one part of the combined Staten Island feature', () => {
  const tile = gunzipSync(
    readFileSync(new URL('../public/harbor/14-4821-6165.gz', import.meta.url)),
  )
  const feature = [...features(decode(tile).building)].find((f) => f.id === spec.feature)
  const matches = feature.loadGeometry().filter(
    (r) =>
      r.length === spec.ring.length + 1 &&
      spec.ring.every(([x, z], i) => {
        const p = r[r.length - 1 - i]
        return p.x - 3 * 4096 === x && p.y + 5 * 4096 === z
      }),
  )
  assert.equal(matches.length, 1)
  assert.equal(feature.properties.render_height, 7)
})

const mesh = new Batch()
draw(mesh, spec)
const { position, detail, index } = mesh.pack()
const points = []
// Independent conversion from the map's harbor-facing edge to along,
// height above grade and distance inland.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (10996 * TILE) / 4096,
    z = position[i + 2] - (24300 * TILE) / 4096
  const n = Math.hypot(22, 35)
  points.push(new Vector3((-22 * x - 35 * z) / n, position[i + 1] + 0.68, (-35 * x + 22 * z) / n))
}
function hit(x, y, d, dx, dy, dd) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd)),
    p = new Vector3()
  let nearest = Infinity,
    found
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance >= nearest) continue
    nearest = distance
    found = { x: p.x, y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return found
}
function near(value, expected, margin = 0.004) {
  assert.ok(Math.abs(value - expected) < margin, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 10, d, 0, -1, 0)

test('flare, main pitches, narrow lean-to and two different cross ridges leave the court open', () => {
  for (const [x, d, y] of [
    [6, 1, 3.265],
    [6, 3.64, 5.275],
    [6, 6.9, 5.267],
    [6, 10, 2.94],
    [11.99, 14.7, 5.01],
    [16.98, 9.6, 6.13],
  ]) {
    const p = top(x, d)
    near(p.y, y, 0.035)
    assert.equal(p.kind, 5)
  }
  assert.equal(top(5.5, 13), undefined)
  assert.equal(top(3.97, 10.52), undefined)
  assert.ok(top(0.4, 5.16).y > 8.35)
  assert.ok(top(17.76, 5.16).y > 8.25)
})

test('the three sets of dormers are asymmetrical and each has recessed glass', () => {
  for (const x of [4, 11.12, 15.78]) {
    const p = hit(x + 0.093, 4.26, -1, 0, 0, 1)
    near(p.d, 1.913)
    assert.equal(p.kind, 9.375)
    assert.ok(top(x, 2.2).y > 6)
  }
  for (const x of [1.8, 5.5, 9.2]) {
    const p = hit(x + 0.055, 4.34, 10, 0, 0, -1)
    near(p.d, 8.847)
    assert.equal(p.kind, 9.375)
  }
  for (const d of [12.81, 15.97]) {
    const p = hit(7.9, 3.69, d + 0.061, 1, 0, 0)
    near(p.x, 9.903)
    assert.equal(p.kind, 9.375)
  }
  assert.ok(top(1.8, 2.2).y < 4)
  assert.ok(top(4, 8.3).y < 4.1)
})

test('veranda is open behind the piers; each canted bay light and stone window has a reveal', () => {
  near(hit(6.5, 1.45, -1, 0, 0, 1).d, 1.9)
  near(hit(2.1, 1.45, -1, 0, 0, 1).d, 2.003)
  assert.ok(hit(5.37, 1.35, -1, 0, 0, 1).d < 0.1)
  for (const [x, d, dx, dd] of [
    [1.91, 10.21, 0, 1],
    [2.91, 9.28, 1.58, 0.92],
    [0.73, 9.31, -1.58, 0.88],
  ]) {
    const n = Math.hypot(dx, dd)
    const p = hit(x + dx / n, 1.23, d + dd / n, -dx / n, 0, -dd / n)
    assert.equal(p.kind, 9.375)
    near(p.distance, 1.103, 0.015)
  }
  for (const d of [13.31, 16.52]) {
    const p = hit(7.1, 1.25, d, 1, 0, 0)
    near(p.x, 8.783)
    assert.equal(p.kind, 9.25)
  }
})

test('bounded footprint relief and no collapsed triangles in the packed drawing', () => {
  assert.ok(index.length < 14500 * 3)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.43 && x < 18.85 && y >= -0.53 && y < 8.41 && z > -0.43 && z < 17.6)
    if (z > 11.26) assert.ok(x > 8.48 && x < 15.41)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9)
  }
})
