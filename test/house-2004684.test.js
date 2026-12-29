import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2004684.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Saint Anselm Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 2004684)
  assert.equal(matching.length, 1)
  assert.equal(select(feature, matching, spec.bin + 1), undefined)
  const changed = matching[0].map(({ x, y }) => ({ x, y }))
  changed[1].x++
  assert.equal(select(feature, [changed], spec.bin), undefined)
})

const batch = new Batch()
select(feature, matching, spec.bin)(batch)
const { index, position, detail } = batch.pack()
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68, (dz * x - dx * z) / span))
}

function hit(x, y, d, down = false) {
  const ray = new Ray(new Vector3(x, y, d), down ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1))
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

function near(value, expected, epsilon = 0.006) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, true)?.y

test('Saint Anselm Church: finite packed vertices inside the church and connected wings', () => {
  assert.ok(index.length <= 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -7.62 && x < 71.35 && y > -1.21 && y < 21 && z > -1.82 && z < 53.89)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('Saint Anselm Church: shallow crossing dome, stepped wings and a low link', () => {
  near(top(5.8, 23.25), 20.9468)
  near(top(7.8, 23.25), 19.5)
  near(top(11.3, 23.25), 18.4)
  near(top(5.8, 12.6), 15.66)
  near(top(5.8, 34), 15.8)
  near(top(20, 10), 4.62)
  near(top(28, 10), 16.89)
  near(top(64, 10), 11.97)
  near(top(5, 50), 6.82)
  assert.equal(top(21, 0), undefined)
  assert.equal(top(50, 27), undefined)
})

test('Saint Anselm Church: three open arches, three upper lights, one stair and asymmetric shutters', () => {
  for (const x of [2.91, 5.805, 8.7]) {
    near(hit(x + 0.22, 3.1, -3).d, 3.12)
    near(hit(x, 6.38, -3).d, 0)
  }
  for (const x of [4.19, 5.8, 7.41]) {
    const pane = hit(x + 0.18, 9.74, -2)
    near(pane.d, 3.42)
    near(pane.kind, 9.375)
  }
  near(hit(17.8, 3.8, -3).d, 3.32)
  near(hit(20.5, 2.55, -3).d, 3.32)
  for (let j = 0; j < 4; j++) near(top(5.8, -1.04 + j * 0.271), 0.16 * (j + 1))
  assert.equal(top(5.8, -1.21), undefined)
})
