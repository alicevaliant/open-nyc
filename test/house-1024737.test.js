import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024737.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
const match = studiesFor(spec.tile.join(','))
const batch = new Batch()
let count = 0
for (const feature of features(tile.building)) {
  if (![2652582670].includes(feature.id)) continue
  for (const rings of classifyRings(feature.loadGeometry())) {
    const draw = match(feature, rings, spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, rings, spec.bin + 1), undefined)
    draw(batch)
    count++
  }
}
assert.equal(count, 1)
const { position, detail, index } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const width = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / width, v = (z1 - z0) / width
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { height: p.y, out: -p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} vs ${expected}`)
}

test('1024737: single part with finite relief within the packed mesh budget', () => {
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const area = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea()
    assert.ok(area > 1e-9, `triangle ${i / 3}`)
  }
})


test('West 46th: pitched shoulders, raised spine, open light wells and diminishing rear terraces', () => {
  function top(x, d) { return hit(x, 80, d, true).height }
  close(top(6, 6.9), 60.65)
  close(top(22, 6.9), 62.65)
  close(top(6, 13), 6.85)
  close(top(22, 13), 62.65)
  close(top(40, 13), 6.85)
  close(top(40, 18), 56.8)
  for (const [d, y] of [[23, 47.1], [24, 41.3], [25, 35.6], [26, 29.9], [28, 6.85]]) {
    close(top(22, d), y)
  }
})


test('46th Street: arches, pediment and alternating sash and masonry reach the packed front', () => {
  assert.ok(hit(21.81, 4.8, -3).kind > 9.125)
  close(hit(21.81, 5.68, -3).out, 0.43)
  close(hit(21.81, 12.25, -3).out, 0.29)
  for (const x of [6.5, 18.02, 25.61, 40.53]) {
    assert.ok(hit(x, 17.3, -3).kind > 9.125)
    close(hit(x + 1, 17.3, -3).out, 0)
  }
})
