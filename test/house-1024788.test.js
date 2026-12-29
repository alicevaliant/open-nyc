import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024788.json' with { type: 'json' }

const key = spec.tile.join(',')
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(key)
const hits = []
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature && feature.id !== 524889980) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, [ring], 0), undefined)
    hits.push(draw)
  }
}
assert.equal(hits.length, 1)
const mesh = new Batch()
hits[0](mesh)
const { position, index, detail } = mesh.pack()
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
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1024788: one matched ground part with bounded non-degenerate mesh', () => {
  assert.ok(index.length < 36000 && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('St Malachy: asymmetric nave with two low decks, recessed entrance and rose', () => {
  near(top(4, 12).y, 11.62)
  near(top(10, 12).y, 10.36)
  near(top(15.51, 12).y, 19.135)
  for (const x of [13.51, 17.51]) near(top(x, 12).y, 16.459)
  near(front(14.87, 1.52).z, -0.13)
  near(front(15.63, 0.1).z, 1.32)
  for (const x of [14.23, 14.93, 15.63, 16.33, 17.03]) assert.ok(front(x, 10).kind > 9.125)
  for (const [x, y] of [[15.63, 13.94], [14.81, 12.55], [16.45, 12.55]]) near(front(x, y).z, 0.15)
})
