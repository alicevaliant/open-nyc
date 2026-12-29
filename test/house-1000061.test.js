import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { draw } from '../src/house-1000061.js'
import spec from '../surveys/1000061.json' with { type: 'json' }

test('only the matched building part selects the 1000061 reconstruction', () => {
  const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 1000061))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 1000061 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 1000061), undefined)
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
const top = (x, d) => hit(x, 120, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Rector Place: five stacks and two deep corner slots read separately', () => {
  for (const i of [0, 9, 21]) {
    const y = 4.5 + i * 2.99
    for (const x of [3.6, 7, 10.93, 14, 18.1]) {
      const glass = hit(x, y + 1, -3)
      near(glass.d, 0.143)
      assert.equal(glass.kind, 9.375)
    }
    near(hit(1, y + 1, -3).d, 0.91)
    near(hit(20.9, y + 1, -3).d, 0.91)
    near(hit(10.58, y - 0.31, -3).d, -0.022)
    near(hit(5.65, y + 0.67, -3).d, 0)
  }
})

test('Rector Place: terrace, roof step, two high flanks and equipment', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(-10, 15), 34.85)
  near(top(25, 22), 34.85)
  near(top(7, 3), 71.5)
  near(top(7, 5), 74.05)
  near(top(-2, 8), 77.1)
  near(top(24, 10), 77.1)
  near(top(11, 13), 81.1)
  near(top(11, 10), 84.35)
  assert.equal(top(10, 24), undefined)
})
