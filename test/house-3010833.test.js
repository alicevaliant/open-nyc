import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3010833.json' with { type: 'json' }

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
const [[x, z], , [r, s]] = spec.ring
const length = Math.hypot(r - x, s - z), u = (r - x) / length, v = (s - z) / length
const vertices = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
  vertices.push(new Vector3(dx * u + dz * v, position[i + 1] + 0.68, dz * u - dx * v))
}

test('3010833: unique tile match, sound triangles within the individual budget', () => {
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

test('42nd Street: rising roofs, set-back doors, returned cornice and open portico', () => {
  near(top(6.53,25),22.49,0.05)
  near(top(2.6,25),20.85,0.1)
  near(top(7,7),16.77,0.09)
  near(top(7,2.2),11.21)
  near(top(7,15.2),19.44)
  for (const x of [1.27,2.49,5.19,8.6,11.27,12.56]) near(front(x,5.13).out,-0.245,0.018)
  assert.ok(front(4,4.19).out < -2.1)
  near(top(6.5,-1),1.657)
  near(front(6.85,10.71).out,0.056,0.04)
  assert.equal(front(6.41,4.15).kind,9.375)
  assert.equal(front(15.2,4.15).kind,9.375)
})
