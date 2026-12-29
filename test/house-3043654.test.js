import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3043654.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const select = studiesFor(spec.tile.join(','))
const batch = new Batch()
let matches = 0
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature) continue
  for (const ring of feature.loadGeometry()) {
    const draw = select(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(select(feature, [ring], 0), undefined)
    draw(batch)
    matches++
  }
}
const { index, position, detail } = batch.pack()
const [[x, z], [r, s]] = spec.ring
const length = Math.hypot(r - x, s - z), u = (r - x) / length, v = (s - z) / length
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  vertices.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
}

test('3043654: unique tile match, sound triangles within the individual budget', () => {
  assert.equal(matches, 1)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i+1]], vertices[index[i+2]])
    assert.ok(t.getArea() > 1e-9, `collapsed triangle ${i/3}`)
  }
})

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i+1], c = index[i+2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = p.distanceTo(ray.origin)
    if (distance < nearest) {
      nearest = distance
      result = { y: p.y, out: p.z, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const top = (x, d) => hit([x, 50, -d], [0, -1, 0]).y
const front = (x, y) => hit([x, y, 7], [0, 0, -1])
function near(actual, expected, eps = 0.01) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} vs ${expected}`)
}

test('Lafayette: belfry, turret, nave pitch, stairs and carved openings', () => {
  near(top(-2.78,1.21),33.88)
  near(top(11.58,2.06),17.28)
  near(top(4.47,13),20,0.05)
  near(top(1,13),16.55,0.13)
  near(top(4.4,-1.45),1.98)
  near(front(4.83,4.2).out,-0.65)
  assert.equal(front(7.52,11.24).kind,9.375)
  assert.equal(front(4.62,10.26).kind,9.375)
})
