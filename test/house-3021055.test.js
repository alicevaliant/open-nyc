import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3021055.js'
import spec from '../surveys/3021055.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 3598 * TILE / 4096
  const z = position[i + 2] - 10082 * TILE / 4096
  const n = Math.hypot(14, -22)
  vertices.push(new Vector3((14 * x + (-22) * z) / n, position[i + 1] + 0.9, ((-22) * x - 14 * z) / n))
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
const top = (x, d) => hit([x, 18, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('the exact tile ring selects the mesh, not other parts of the site', () => {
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

test('no collapsed packed triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('main gable drops faster to the park rear and keeps both chimney sites free above the ridge', () => {
  near(top(4.42, 0.8).y, 6.799)
  near(top(4.42, 5.9).y, 6.28)
  near(top(4.42, 3.13).y, 9.11)
  near(top(0.43, 3.13).y, 9.11)
  near(top(11.1, 3.13).y, 9.11)
})

test('southeast face: five recessed sashes, left door, contrasting shutter depths', () => {
  for (const x of [2.02, 5.4, 8.88]) {
    near(front(x + 0.14, 4.1).d, 0.162)
    assert.equal(front(x + 0.14, 4.1).kind, 9.375)
    near(front(x + 0.91, 4.1).d, -0.112)
    if (x > 3) near(front(x + 0.14, 1.43).d, 0.162)
  }
  near(front(1.76, 1.4).d, 0.2)
  near(front(2.26, 1.2).d, 0.07)
})
