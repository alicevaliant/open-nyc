import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3059185.js'
import spec from '../surveys/3059185.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - spec.ring[0][0] * TILE / 4096
  const z = position[i + 2] - spec.ring[0][1] * TILE / 4096
  const u = spec.ring[1][0] - spec.ring[0][0], v = spec.ring[1][1] - spec.ring[0][1]
  const n = Math.hypot(u, v)
  vertices.push(new Vector3((v * z + u * x) / n, position[i + 1] + 0.9, (v * x - u * z) / n))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let result, nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    nearest = distance
    result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
  }
  return result
}
const top = (x, d) => hit([x, 42, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -8], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('the exact tile ring selects the mesh, not the rest of the shared feature', () => {
  const path = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(path)))
  const study = studiesFor(spec.tile.join(','))
  let matches = 0
  for (const feature of features(tile.building)) {
    if (feature.id !== spec.feature) continue
    for (const ring of feature.loadGeometry()) {
      if (study(feature, [ring], spec.bin)) matches++
    }
  }
  assert.equal(matches, 1)
})

test('packed study triangles stay finite, non-degenerate and within budget', () => {
  assert.ok(index.length < 12000 * 3, `${index.length / 3} triangles`)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('five recessed arched lights above the sails, with solid masonry between', () => {
  for (const x of [12.65, 20.05, 27.45, 34.85, 42.25]) {
    for (const y of [9.55, 16.23]) {
      const p = front(x + 0.33, y)
      assert.ok(p.kind > 9.125)
      near(p.d, y < 10 ? 0.665 : 0.68)
    }
    near(front(x + 3, 16.23).d, -0.014)
    near(top(x, -1.17).y, 20.92, 0.21)
  }
  near(top(27.45, -5.98).y, 4.61, 0.01)
  assert.equal(top(27.45, -6.05), undefined)
})

test('roof breaks independently over the two halls; the deep slot stays open', () => {
  for (const [x, d, h] of [[4, 7, 19.72], [15, 6, 23.71], [15, 25, 22.65],
    [16, 40, 28.28], [12, 53, 26.85], [47, 50, 24.66]]) near(top(x, d).y, h)
  assert.equal(top(24, 45), undefined)
})
