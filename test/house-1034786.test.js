import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1034786.js'
import spec from '../surveys/1034786.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 4758 * TILE / 4096
  const z = position[i + 2] - -11920 * TILE / 4096
  const n = Math.hypot(27, 15)
  vertices.push(new Vector3((27 * x + (15) * z) / n, position[i + 1] + 0.68, ((15) * x - 27 * z) / n))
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
const top = (x, d) => hit([x, 130, d], [0, -1, 0])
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

test('the middle of the 54th Street notch stays open at grade; terraces step back twice', () => {
  assert.equal(top(17, 1.5), undefined)
  near(top(4.8, 1.3).y, 67.64)
  near(top(4.8, 10).y, 80.29)
  near(top(8.1, 7.7).y, 97.15)
  near(top(14.97, 19.45).y, 118.43)
  near(top(21, 14.6).y, 109.96)
  near(top(21, 10).y, 105.374, 0.01)
})

test('paired 54th Street lights, west gallery and twin arch balcony', () => {
  for (const x of [9.2, 10.5, 13.41, 14.71, 18.1, 19.4, 22.43, 23.73, 26.61, 27.91]) {
    near(front(x + 0.18, 85.31).d, 6.912)
    assert.equal(front(x + 0.18, 85.31).kind, 9.375)
  }
  near(front(18.35, 99.5).d, 7.19)
  const avenue = hit([-2, 91.1, 14.42], [1, 0, 0])
  assert.equal(avenue.kind, 9.375)
})
