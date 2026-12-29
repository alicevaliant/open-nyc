import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1063531.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1063531))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1063531)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 150, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('BIN 1063531 fits the illustrated geometry budget without degenerate faces', () => {
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Wadsworth: recessed colonnade, arched louver, lantern void and measured gable', () => {
  near(front(.55, 4).z, 0.029)
  near(front(5.4, 2).z, -1.47)
  near(front(12.5, 1).z, -1.16)
  near(front(5.7, 20).z, -2.415)
  assert.equal(front(5.3, 29.7), undefined)
  near(top(5.7, 5.1).y, 37.02)
  near(top(5.62, 18).y, 14.16)
  near(top(10.62, 18).y, 12.125)
  near(top(12, 30).y, 5.52)
})

test('only the western tile buffer copy of the church is suppressed', () => {
  const west = new URL('../public/harbor/14-4826-6152.gz', import.meta.url)
  const layer = decode(gunzipSync(readFileSync(west))).building
  const western = [...features(layer)].find(f => f.id === 2718820390)
  const select = studiesFor('4826,6152')
  const copies = western.loadGeometry().filter(r => select(western, [r], spec.bin))
  assert.equal(copies.length, 1)
  assert.ok(copies[0].some(p => p.x === 4160))
  const clipped = new Batch()
  select(western, copies, spec.bin)(clipped)
  assert.equal(clipped.indices.length, 0)
})
