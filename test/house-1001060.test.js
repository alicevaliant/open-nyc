import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001060.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature &&
  f.loadGeometry().some(r => match(f, [r], spec.bin)))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001060))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, spec.bin)(m)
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
const top = (x, d) => probe([x, 115, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)


test('West Street: narrow sidelights and wide center below eight stacks', () => {
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (const x of [5.41, 8.68, 13, 17.18, 20.94]) {
    const head = front(x + 0.36, 7.42)
    near(head.z, -0.445)
    near(head.kind, 9.375)
  }
  near(front(14.48, 3.92).z, -0.27)
  near(front(7.12, 2).z, 0.13)
  for (const x of [1.76, 5.41, 8.68, 11.53, 14.18, 17.18, 20.94, 24.32]) {
    for (const y of [12, 30, 51]) near(front(x, y).z, -0.19)
    near(front(x, 10).z, 0.09)
  }
})

test('West Street: only the measured terrace, no duplication of the upper or flanking map parts', () => {
  near(top(1.5, 9).y, 54.32)
  near(top(14, 6).y, 54.32)
  assert.equal(top(14, 22), undefined)
  assert.equal(top(-3, 7), undefined)
  assert.equal(top(29, 6), undefined)
  near(probe([-3, 33.48, -2.1], [1, 0, 0]).kind, 9.375)
  near(probe([-3, 18, -2.1], [1, 0, 0]).kind, 0)
})
