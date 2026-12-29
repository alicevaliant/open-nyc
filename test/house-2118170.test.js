import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2118170.json' with { type: 'json' }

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
  vertices.push(new Vector3(x*u + z*v, position[i+1] + 1.56, x*v - z*u))
}

test('2118170: exact tile dispatch emits a finite nondegenerate mesh within budget', () => {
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

test('wings, lower decks and retained upper map feature stay distinct', () => {
  for (const x of [-10,24,45]) near(top(x,12),21.75)
  near(top(8,30),19.53)
  near(top(30,31),13.37)
  near(top(70,10),2.43)
  assert.ok(vertices.every(p => p.y <= 33.571))
  const map = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4829-6150.gz', import.meta.url))))
  const upper = [...features(map.building)].find(f => f.id === 3349655452)
  assert.equal(studiesFor('4829,6150')(upper, upper.loadGeometry(), spec.bin), undefined)
})

test('four shafts project in front of three glazed bays; steps descend from the doors', () => {
  for (const x of [0.87,5.04,11.12,15.35]) assert.ok(front(x,11).depth < -2.3)
  for (const x of [3.12,8.13,13.08]) assert.equal(front(x,11).material,9.375)
  near(top(8,-3.62),4)
  assert.ok(top(8,-8.1) < 2.1 && top(8,-8.1) > 1.6)
})
