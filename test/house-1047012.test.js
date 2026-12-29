import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1047012.js'
import spec from '../surveys/1047012.json' with { type: 'json' }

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
    result = { x: p.x, d: p.z, y: p.y, kind: detail[a * 3 + 2] }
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
      if (!study(feature, [ring], spec.bin)) continue
      matches++
      assert.equal(study(feature, [ring], 0), undefined)
      const altered = ring.slice()
      altered[2] = { x: ring[2].x, y: ring[2].y + 1 }
      assert.equal(study(feature, [altered], spec.bin), undefined)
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

test('three first-floor arches and three superposed ranks of recessed lights', () => {
  for (const x of [3.8, 8.35, 12.96]) {
    near(front(x + 0.204, 5.42).d, x === 8.35 ? 1.47 : 1.23)
    if (x !== 8.35) near(front(x + 0.27, 5.42).d, 0.984)
    for (const y of [10.87, 17.06, 21.57]) {
      const p = front(x + 0.27, y)
      assert.ok(p.kind > 9.125)
      near(p.d, 1.28)
    }
    near(front(x + 0.27, 19).d, 0.94)
  }
  near(front(8.35, 7.15).d, -0.5)
  near(front(8.35, 8.22).d, -0.472)
})

test('the west drive looks into two short return bays, not through the long side wall', () => {
  for (const d of [3.65, 8.18]) {
    const p = hit([-6, 17.06, d], [1, 0, 0])
    assert.ok(p.kind > 9.125)
    near(p.x, 0.34 - 0.0125 * (d - 0.94), 0.005)
  }
  const wall = hit([-6, 17.06, 15], [1, 0, 0])
  near(wall.x, -0.176, 0.005)
  assert.equal(wall.kind, 0)
})

test('lower stepped rear corner, hipped front and both raised roof volumes', () => {
  for (const [x, d, h] of [[6, 2.35, 26.68], [6, 4.3, 28.06], [6, 17, 29.16],
    [11, 15, 33.02], [13, 15, 36.7], [13, 21, 39.37], [13, 28, 7.82]]) near(top(x, d).y, h, 0.02)
  assert.equal(top(15.18, 31), undefined)
  assert.equal(top(5, -1.68), undefined)
})
