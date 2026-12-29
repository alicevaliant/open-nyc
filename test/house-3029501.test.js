import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3029501.js'
import spec from '../surveys/3029501.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, detail, index } = batch.pack()
const vertices = []
// From the decoded front seam, metres to street right, up and inward.
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 8503 * TILE / 4096
  const z = position[i + 2] - 10139 * TILE / 4096
  const n = Math.hypot(15, 4)
  vertices.push(new Vector3((15 * x + 4 * z) / n, position[i + 1] + 0.68, (4 * x - 15 * z) / n))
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

test('3029501: exact ring selects one mesh', () => {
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

test('3029501: no collapsed packed triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Kol Israel: declining main plane, raised rear and right cover', () => {
  near(top(3, 7).y, 11.299)
  near(top(3, 30).y, 10.593)
  near(top(6, 5).y, 13.6)
  near(top(6, 2.5).y, 12.505)
  near(top(2, 35).y, 12.466)
  near(top(6, 35).y, 11.594)
  near(top(3, -0.37).y, 12.48)
})

test('St Johns Place: five narrow windows and a stepped portal with a deep wheel', () => {
  for (const x of [2.7, 3.53, 4.36, 0.84, 6.19]) {
    const pane = front(x - 0.1, x > 2 && x < 5 ? 8.34 : 4.18)
    near(pane.d, -0.28)
    assert.equal(pane.kind, 9.375)
  }
  near(front(1.73, 3).d, -0.48, 0.02)
  near(front(3.515, 1.4).d, -1.59)
  near(front(3.105, 1.6).d, 0.74)
  const wheel = front(3.68, 5.07)
  near(wheel.d, 0.72)
  assert.equal(wheel.kind, 9.375)
})
