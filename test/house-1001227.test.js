import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001227.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1001227))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1001227)(m)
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

test('BIN 1001227 fits the illustrated geometry budget without degenerate faces', () => {
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('eight Broadway colonnades above a retained map base, with an open roof shoulder', () => {
  // Map retail wall at grade, bronze divisions and masonry shafts above.
  near(front(3.1, 2).z, 0)
  near(front(3.1, 2).kind, 1.2341919)
  for (let i = 0; i < 8; i++) {
    const floor = 10.65 + i * (106 - 10.65) / 8
    near(front(2.4, floor + 4).kind, 9.375)
    near(front(3.05, floor + 4).z, .2)
    near(front(5.615, floor + 4).z, .738)
    near(front(8.7, floor).z, 1.02)
  }
  near(top(5, 2).y, 106)
  near(top(8, .54).y, 110.54)
  near(top(23, 16).y, 106)
  const high = Math.max(...points.map(p => p.y))
  near(high, 114.68) // no overlap with either map setback
})

test('Dey pairs flank the first broad pier; the upper map parts stay unselected', () => {
  const side = depth => probe([-3, 15, -depth], [1, 0, 0])
  for (const center of [5, 10.13, 15.26, 20.39, 27.25]) {
    near(side(center + .8).kind, 9.375)
    near(side(center - .8).kind, 9.375)
  }
  near(side(23.82).kind, 0)
  for (const id of [1573673842, 1573673822]) {
    const upper = [...features(tile.building)].find(f => f.id === id)
    assert.equal(upper.properties.render_min_height, 114)
    assert.equal(match(upper, upper.loadGeometry(), spec.bin), undefined)
  }
})
