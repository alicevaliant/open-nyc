import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3058036.js'
import spec from '../surveys/3058036.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 4858 * TILE / 4096
  const z = position[i + 2] - 4785 * TILE / 4096
  const n = Math.hypot(2, 14)
  vertices.push(new Vector3((2 * x + 14 * z) / n, position[i + 1] + 0.68, (14 * x - 2 * z) / n))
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
const top = (x, d) => hit([x, 50, d], [0, -1, 0])
const front = (x, y) => hit([x, y, -4], [0, 0, 1])
function near(value, target, eps = 0.003) {
  assert.ok(Math.abs(value - target) < eps, `${value} vs ${target}`)
}

test('3058036: exact ring selects one mesh', () => {
  const path = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(path)))
  const study = studiesFor(spec.tile.join(','))
  let matches = 0
  for (const feature of features(tile.building)) {
    if (feature.id !== spec.feature) continue
    for (const ring of feature.loadGeometry()) {
      if (!study(feature, [ring], spec.bin)) continue
      assert.equal(study(feature, [ring], -1), undefined)
      matches++
    }
  }
  assert.equal(matches, 1)
})

test('3058036: no collapsed packed triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Walt Whitman: hip ridges, entrance tablet, stepped rear', () => {
  near(top(2, 7.65).y, 9.66)
  near(top(3, 11.25).y, 9.04)
  near(top(-3.34, 14.92).y, 5.83)
  near(top(-5, 19).y, 3.58)
  near(top(3, -0.1).y, 7.96)
  near(top(3, -2.32).y, 0.576)
  near(top(9.48, -1.1).y, 0.45)
})

test('library: deep glazed entry and three right-wing sashes on the second plane', () => {
  near(front(2.6, 2.2).d, 0.30)
  near(front(3.3, 4.41).d, 0.28)
  for (const x of [8.6, 10.3, 12]) {
    const light = front(x, 4.56)
    assert.equal(light.kind, 9.375)
    near(light.d, 1.344 + 0.03279 * (x - 6.593) + 0.21)
  }
  near(front(12, 2.5).d, 1.051)
})
