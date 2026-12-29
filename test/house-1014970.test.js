import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1014970.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('Japanese American United Church: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1014970)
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

test('Church: packed mesh fits the study budget, including the offset rear spur', () => {
  assert.ok(index.length <= 3 * 12000)
  for (const { x, y, z } of points) assert.ok(x > -0.07 && x < 18.06 && y > -1.21 && y < 18 && z > -0.34 && z < 18.89)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
  assert.equal(top(15, 16), undefined)
  near(top(15, 18), 5.74)
  near(top(8, 4), 12.45)
  near(top(1.5, 10), 14.94)
  near(top(10, 10), 16.38)
  near(top(8, 0.2), 13.48)
})

test('Church: paired ribbon lights, projecting ironwork and two independent entry setbacks', () => {
  for (const y of [7, 7.9, 10.2, 11.3]) {
    for (let i = 0; i < 7; i++) {
      const pane = hit(3.97 + 1.292 * i, y, -1)
      near(pane.d, 0.188)
      near(pane.kind, 9.375)
    }
  }
  near(hit(0.97, 1.5, -1).d, 0.469)
  near(hit(11.5, 1.5, -1).d, 0.268)
  near(hit(1.64, 9, -1).d, -0.113)
  near(hit(7.18, 1.1, -1).d, -0.321)
  near(hit(4.02, 1.3, -1).d, -0.252)
})
