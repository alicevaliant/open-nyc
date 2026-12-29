import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1038577.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const selected = [...features(tile.building)]
  .filter(f => f.id === spec.feature)
  .flatMap(f => f.loadGeometry().filter(r => match(f, [r], spec.bin)).map(r => [f, [r]]))
assert.equal(selected.length, 1)
const [[feature, rings]] = selected
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1038577)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
const top = (x, d) => probe([x, 200, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('exact ring packs within budget without collapsed faces', () => {
  assert.ok(index.length < 36000 && position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Third Avenue curtain: 12 west and 24 south bays continue across both bands', () => {
  const west = i => front(i * 34.6405 / 12, 100.1)
  const south = i => probe([40, 100.1, -i * 68.67 / 24], [-1, 0, 0])
  for (const [n, at] of [[12, west], [24, south]]) {
    for (let i = 0; i < n; i++) {
      assert.equal(at(i).kind, 0)
      near(at(i + 0.5).kind, 9.375)
    }
  }
  for (const [bottom, top, count] of [[49.85, 131.3, 22], [138.1, 178.05, 11]]) {
    for (let j = 0; j < count; j++) {
      const y = bottom + (top - bottom) * j / count
      near(front(1.44, y + 0.25).z, 0)
      near(front(1.44, y + 2).z, -0.15)
    }
  }
  for (const h of [43, 47, 49.5, 132, 136, 137.9]) {
    near(front(1.44, h).z, -0.38)
    near(front(2.89, h).z, 0.1)
  }
})

test('high plate ends at the measured roof break; no extra penthouse', () => {
  near(top(8, 5).y, 178.05)
  near(top(1, 68).y, 178.05)
  near(top(1, 69).y, 23.67)
  near(top(25, 76).y, 23.67)
  assert.equal(top(12, 79), undefined)
  assert.ok(points.every(p => p.y < 178.06))
})
