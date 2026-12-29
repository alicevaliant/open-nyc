import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1079877.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const parts = feature.loadGeometry()
const southern = parts.filter(r => select(feature, [r], spec.bin))

test('462 Broadway: only the Grand Street half of this BIN is replaced', () => {
  const north = parts.find(r => r[0].x === 789 && r[0].y === 4096 - 1677)
  assert.ok(north)
  assert.equal(select(feature, [north], spec.bin), undefined)
  assert.equal(southern.length, 1)
  assert.equal(southern[0][0].x, 752)
  assert.equal(select(feature, southern, 0), undefined)
})

const batch = new Batch()
select(feature, southern, spec.bin)(batch)
const { position, detail, index } = batch.pack()
const pts = []
for (let i = 0; i < position.length; i += 3) {
  const dx = position[i] - 635 * TILE / 4096, dz = position[i + 2] + 1693 * TILE / 4096
  const span = Math.hypot(117, 74)
  pts.push(new Vector3((117 * dx + 74 * dz) / span, position[i + 1] + 0.68, (74 * dx - 117 * dz) / span))
}

test('462 Broadway: packed corner model is finite, nondegenerate and within budget', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(pts[index[i]], pts[index[i + 1]], pts[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

function probe(x, y, depth, axis) {
  const ray = new Ray(new Vector3(x, y, depth), new Vector3(...axis))
  const p = new Vector3()
  let distance = Infinity, kind
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]
    if (!ray.intersectTriangle(pts[a], pts[index[i + 1]], pts[index[i + 2]], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      distance = d
      kind = detail[3 * a + 2]
    }
  }
  return { distance, kind }
}

test('462 Broadway: the six Broadway lights, two Grand arcades and their pilasters', () => {
  for (let i = 0; i < 6; i++) assert.equal(probe(-2, 14.6, 1.87 + 2.465 * i, [1, 0, 0]).kind, 9.375)
  for (const left of [8.15, 36.95]) {
    for (let i = 0; i < 7; i++) {
      const x = left + 17.55 * (i + 0.5) / 7
      assert.equal(probe(x, 27.32, -2, [0, 0, 1]).kind, 9.375)
      assert.notEqual(probe(x + 0.8, 27.32, -2, [0, 0, 1]).kind, 9.375)
    }
    assert.ok(probe(left, 14.7, -2, [0, 0, 1]).distance < 1.6)
  }
})

test('462 Broadway: upper roof patch stops behind the Broadway eave', () => {
  const top = (x, d) => 50 - probe(x, 50, d, [0, -1, 0]).distance
  for (const [x, d, y] of [[5, 8, 29.35], [8, 8, 32.86], [46, 8, 29.35], [24, -1, 30]]) {
    assert.ok(Math.abs(top(x, d) - y) < 0.005)
  }
})
