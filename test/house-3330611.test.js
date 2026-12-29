import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-3330611.js'
import spec from '../surveys/3330611.json' with { type: 'json' }

test('only the matched building part selects the 3330611 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3330611))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3330611 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3330611), undefined)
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

test('Sixth Street jambs, paired sash and shallow steps', () => {
  for (const x of [2.87, 26.55]) {
    near(hit(x - 0.52, 1.81, -2).d, 0.31)
    near(top(x, -0.56), 0.14)
    near(hit(x + 1.4, 2.9, -2).d, -0.105)
  }
  for (let i = 1; i <= 9; i++) {
    const x = 2.95 * i
    for (const y of [6.75, 10.4, 15.08]) {
      near(hit(x - 0.4, y, -2).d, 0.224)
      near(hit(x, y, -2).d, 0.135)
    }
    if (i >= 3 && i <= 6) near(hit(x - 0.23, 2.46, -2).d, 0.224)
  }
})

test('inclined school roof, taller street edge, two housings and rear offsets', () => {
  near(top(14.6, 0.2), 21.43)
  near(top(15, 2), 19.324)
  near(top(14, 28), 18.856)
  near(top(2, 10), 21.69)
  near(top(26, 10.5), 21.8)
  assert.equal(top(26, 16.5), undefined)
  assert.equal(top(3, 13), undefined)
  assert.equal(top(6, -1.5), undefined)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
