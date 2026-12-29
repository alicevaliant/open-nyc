import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1009722.json' with { type: 'json' }

const file = new URL('../public/harbor/14-' + spec.tile.join('-') + '.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matching = rings.filter((r) => select(feature, [r], spec.bin))

test('55 West 13th Street: only the exact mapped polygon and BIN are registered', () => {
  assert.equal(spec.bin, 1009722)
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
const top = (x, d) => hit(x, 90, d, true)?.y

test('55 West 13th Street: illustrated mesh is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('55 West 13th Street: front roof, conical crest and split back line', () => {
  near(top(2.5, 3), 42.49)
  near(top(11.19, 15.49), 55.83)
  near(top(26.2, 12.31), 48.64)
  near(top(2.41, 30), 16.5)
  near(top(11.22, 31), 42.88)
  near(top(25.71, 28.8), 46.82)
  assert.equal(top(25, 32), undefined)
})

test('55 West 13th Street: four triplets in six ranks and right-hand canopy', () => {
  for (const x of [4.55, 11.55, 18.61, 25.79]) {
    for (const dx of [-1.86, 0, 1.86]) {
      for (const y of [13.9, 18.3, 22.8, 27.3, 31.4, 38.25]) {
        const pane = hit(x + dx, y, -2)
        assert.ok(pane.kind > 9.125)
        near(pane.d, 0.28)
      }
    }
  }
  near(top(17, -1.9), 4.61)
  assert.equal(top(6, -1.9), undefined)
  near(hit(3.5, 4.8, -2).d, -0.76)
})
