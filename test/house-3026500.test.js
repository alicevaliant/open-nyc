import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3026500.json' with { type: 'json' }

function match(tile, id) {
  const url = new URL(`../public/harbor/14-${tile.join('-')}.gz`, import.meta.url)
  const map = decode(gunzipSync(readFileSync(url)))
  const select = studiesFor(tile.join(','))
  const draws = []
  for (const f of features(map.building)) {
    if (f.id !== id) continue
    for (const ring of f.loadGeometry()) {
      const draw = select(f, [ring], spec.bin)
      if (!draw) continue
      assert.equal(select(f, [ring], -1), undefined)
      assert.equal(select(f, [ring.slice(1)], spec.bin), undefined)
      draws.push(draw)
    }
  }
  assert.equal(draws.length, 1)
  const batch = new Batch()
  draws[0](batch)
  return batch.pack()
}

const { position, detail, index } = match(spec.tile, spec.feature)
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  vertices.push(new Vector3(x*u + z*v, position[i+1] + 0.68, x*v - z*u))
}

test('3026500: exact tile dispatch emits a finite nondegenerate mesh within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(vertices[index[i]], vertices[index[i+1]], vertices[index[i+2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i/3}`)
  }
})

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  let nearest = Infinity, result
  const p = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i+1], c = index[i+2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance < nearest) {
      nearest = distance
      result = { height: p.y, depth: p.z, material: detail[3*a+2] }
    }
  }
  return result
}
const top = (x, d) => hit([x, 50, d], [0, -1, 0]).height
const front = (x, y) => hit([x, y, -18], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a-b) < 0.008, `${a} vs ${b}`)

test('the identical east buffer cannot cover the fitted frontage', () => {
  assert.equal(match([4825, 6163], 2418104090).index.length, 0)
})

test('main and lower rear deck in the measured strips', () => {
  near(top(5, 9), 12.91)
  near(top(7, 23.4), 10.71)
})

test('crest, ring, five-light arcade and landing on Eighth Avenue', () => {
  near(top(7.345,0.18),15.81)
  assert.equal(front(7.34,10.69).material,9.375)
  for (const x of [5.7,6.52,7.34,8.16,8.98]) assert.equal(front(x,7.04).material,9.375)
  near(top(6.1,-2.5),2.66)
  assert.ok(top(13,-2.5) < 1.1)
})

test('14th Street: all four high center lights above spandrels', () => {
  for (const d of [4.62, 8.85, 13.08, 17.31]) {
    const side = (y) => hit([-3, y, d], [1, 0, 0]).material
    assert.equal(side(10.1), 9.375)
    assert.equal(side(7), 0)
    assert.equal(side(5), 9.375)
  }
})
