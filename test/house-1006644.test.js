import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1006644.json' with { type: 'json' }

const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))))
const match = studiesFor('4824,6159')
const m = new Batch()
let count = 0
for (const f of features(tile.building)) {
  if (![2478386300, 5417746032].includes(f.id)) continue
  for (const rings of classifyRings(f.loadGeometry())) {
    const draw = match(f, rings, spec.bin)
    if (!draw) continue
    assert.equal(f.id, 2478386300)
    assert.equal(match(f, rings, 0), undefined)
    count++
    draw(m)
  }
}
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const local = []
for (let i = 0; i < position.length; i += 3) {
  const p = new Vector3(position[i] - a[0] * TILE / 4096, position[i + 1] + 0.68, position[i + 2] - a[1] * TILE / 4096)
  local.push(p.applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function hit(x, h, z, dx, dy, dz) {
  const ray = new Ray(new Vector3(x, h, z), new Vector3(dx, dy, dz)), p = new Vector3()
  let distance = Infinity, point
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(local[index[i]], local[index[i + 1]], local[index[i + 2]], false, p)) continue
    if (p.distanceTo(ray.origin) >= distance) continue
    distance = p.distanceTo(ray.origin)
    point = { h: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
  }
  return point
}
const roof = (x, depth) => hit(x, 40, -depth, 0, -1, 0)?.h
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.015, `${actual} vs ${expected}`)

test('St George: one ground part, low nave and corner cupola below retained stack', () => {
  assert.equal(count, 1)
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  assert.ok(local.every(p => p.y <= 33.701 && p.z < 2.05))
  near(roof(11.144, 4), 17.79)
  near(roof(20.4, 4.5), 6.3)
  near(roof(20.4, 29.2), 5.15)
  near(roof(11.1, 14), 33.7)
  near(roof(20.738, 1.55), 16.18)
})

test('St George: stepped portal, independent corner lights and Taras transept', () => {
  near(hit(10.25, 7, 0.2, 0, -1, 0).h, 6.03)
  near(roof(10.25, -1.9), 0.15)
  assert.equal(roof(10.25, -2.2), undefined)
  const glass = (d, h) => hit(26, h, -d, -1, 0, 0).kind
  for (const d of [0.91, 1.55, 2.19]) near(glass(d, 7.6), 9.375)
  near(glass(1.45, 2.15), 9.375)
  near(glass(18.31, 10.46), 9.375)
  assert.notEqual(glass(18.31, 13.1), 9.375)
})
