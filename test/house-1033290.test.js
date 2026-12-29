import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1033290.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('B’nai Jeshurun: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1033290)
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

test('B’nai Jeshurun: finite nondegenerate packed geometry', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i+1]], points[index[i+2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i/3}`)
  }
})

test('West 88th: short barrel, rear shoulders and narrower tail', () => {
  near(top(11.9, 3.8), 21.15)
  near(top(11.9, 13), 14.88)
  near(top(7.3, 9.2), 18.86)
  near(top(3, 16), 13.119)
  near(top(13.5, 17), 17.13)
  assert.equal(top(0.3, 24), undefined)
  near(top(12, 25), 14.88)
})

test('West 88th: central rose and door sit behind the two narrow lights', () => {
  for (const x of [3.86, 19.75]) {
    const slit = hit(x, 6, -4)
    near(slit.d, -0.035)
    assert.ok(slit.kind > 9.125)
  }
  near(hit(11.1, 1.4, -4).d, 2.24)
  near(hit(11.79, 9.97, -4).d, 2.31)
  near(top(1.8, 1.38), 18.59)
})
