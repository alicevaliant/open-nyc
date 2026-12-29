import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015937.json' with { type: 'json' }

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

test('1015937: one exact part with finite, noncollapsed triangles', () => {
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

test('400 Fifth: two angled lights at each of five and eight bay centers', () => {
  const w = Math.hypot(50, 28) * TILE / 4096, d = Math.hypot(37, 67) * TILE / 4096
  const skew = (50 * 37 - 28 * 67) * (TILE / 4096) ** 2 / w
  const depth = Math.sqrt(d * d - skew * skew)
  function east(u, y) {
    const normal = new Vector3(depth / d, 0, skew / d)
    const origin = new Vector3(w + skew * u / d, y, -depth * u / d)
    const p = hit(origin.clone().addScaledVector(normal, 4).toArray(), normal.clone().negate().toArray())
    return p.sub(origin).dot(normal)
  }
  for (const [count, length, probe] of [[5, w, (x, y) => front(x, y).z], [8, d, east]]) {
    for (let i = 0; i < count; i++) {
      const x = length * (i + 0.5) / count
      near(probe(x, 60), 0.23)
      near(probe(x, 119), 0.37)
      near(probe(x + 0.3, 79), !i || i === count - 1 ? 0 : 0.05)
      near(probe(x, 189), 0.405)
      for (const sign of [-1, 1]) {
        assert.ok(probe(x + sign * 0.28, 119) > probe(x + sign * 0.85, 119))
      }
    }
  }
})

test('the deck behind the screen has two heights; lower walls retain generated material', () => {
  near(top(15, 5), 185.53)
  near(top(15, 26), 191.2)
  near(top(2, -0.2), 193.33)
  const kinds = []
  for (const [i, p] of points.entries()) {
    if (p.y < 35) kinds.push(detail[i * 3 + 2])
    assert.ok(p.y < 193.34)
  }
  assert.equal(kinds.length, 8)
  assert.equal(kinds.filter(k => Math.floor((k - 2) * 16) === 3).length, 4)
  assert.equal(kinds.filter(k => Math.floor((k - 2) * 16) === 2).length, 4)
})
