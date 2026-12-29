import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000808.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000808))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1000808 + 1), undefined)
match(feature, rings, 1000808)(batch)
const { position, index, detail } = batch.pack()
const [[x0, z0], [x1, z1]] = spec.ring
const length = Math.hypot(x1 - x0, z1 - z0), u = (x1 - x0) / length, v = (z1 - z0) / length
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  const ray = new Ray(new Vector3(x, y, d), new Vector3(dx, dy, dd))
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || best.distance > distance) best = { y: p.y, d: p.z, kind: detail[3 * a + 2], distance }
  }
  return best
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 160, d, 0, -1, 0)?.y

test('1000808: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('61 Broadway: U roof does not fill the generated court', () => {
  near(top(4, 9), 133.75)
  near(top(4, 52), 133.75)
  near(top(18, 32), 133.75)
  assert.equal(top(4, 32), undefined)
  const podium = [...features(tile.building)].find(f => f.id === 3700801422)
  assert.equal(match(podium, podium.loadGeometry(), spec.bin), undefined)
})

test('61 Broadway: four quartets, deep reveals, projecting head, map base', () => {
  assert.equal(detail.filter((n, i) => i % 3 === 2 && n === 9.5).length, 28 * 16 * 4)
  for (const x of [2.04, 3.68, 5.32, 6.96, 9.88, 17.72, 25.56]) {
    const pane = hit(x, 24, -2)
    near(pane.d, 0.205)
    assert.equal(pane.kind, 9.5)
    near(hit(x, 24 + 26 * 3.81, -2).d, 0.205)
  }
  near(hit(8.4, 24, -2).d, 0)
  near(hit(8.4, 131, -2).d, -1.82)
  assert.equal(Math.floor(hit(8.4, 6, -2).kind), 1)
})
