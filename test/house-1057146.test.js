import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1057146.js'
import spec from '../surveys/1057146.json' with { type: 'json' }

test('only the matched building part selects the 1057146 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1057146))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1057146 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1057146), undefined)
})

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring, n = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / n, v = (z1 - z0) / n, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, up = false) {
  const ray = new Ray(new Vector3(x, y, d), up ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('west double sashes behind relief panels, narrow lights between pairs', () => {
  for (const h of [5.15,8.07,13.91,25.59,46.03]) {
    near(hit(25.02,h+0.29,-1).d,0.24)
    near(hit(5.46,h+0.29,-1).d,0.24)
    near(hit(25.45,h+0.29,-1).d,0.176)
  }
  near(hit(25.45,6.585,-1).d,-0.31)
  near(hit(23,12.27,-1).d,-0.27)
})

test('roof interior, raised masses and light court', () => {
  near(top(8,6),48.04)
  near(top(19,8.8),54.4)
  near(top(6.1,26.1),54.54)
  assert.ok(top(14.45,26.68)>59.5)
  near(top(11.1,0.25),49.95)
  assert.equal(top(18,18),undefined)
  assert.equal(top(9,-1),undefined)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
