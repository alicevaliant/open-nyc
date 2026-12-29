import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1081602.json' with { type: 'json' }

const tile = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const { building } = decode(gunzipSync(readFileSync(tile)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().map((ring) => study(feature, [ring], spec.bin)).filter(Boolean)
assert.equal(matches.length, 1)
const mesh = new Batch()
matches[0](mesh)
const { index, position, detail } = mesh.pack()
assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))

// Probe the emitted mesh in frontage, elevation and inward depth metres.
const [[a, b], [c, d]] = spec.ring
const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let best = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const dist = p.distanceTo(ray.origin)
    if (dist < best) {
      hit = { x: p.x, h: p.y, depth: p.z, kind: detail[a * 3 + 2] }
      best = dist
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const roof = (x, d) => probe([x, 110, d], [0, -1, 0])?.h
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} != ${b}`)

test('163 West 125th: the upper end wall cantilevers over the glazed lower floors', () => {
  const upper = front(7.4, 54.46)
  assert.equal(upper.kind, 9.375)
  close(upper.depth, 0.033)
  const lower = front(7.9, 23.13)
  assert.equal(lower.kind, 9.375)
  assert.ok(lower.depth > 3.1 && lower.depth < 3.4)
  assert.ok(front(7.4, 4.4).depth > 4.7)
  close(roof(6, 2), 79.05)
  close(roof(6, 59), 79.05)
  close(roof(7, 23), 84.23)
  close(roof(-2.7, 26), 89.05)
  close(roof(-2.3, 16.4), 91.2)
})

test('163 West 125th: fifteen lights across sixteen bands beneath the projecting brow', () => {
  const south = (depth, h) => probe([-10, h, depth], [1, 0, 0])
  for (let i = 0; i < 15; i++) {
    const d = 19.45 + (i + 0.5) * 22.68 / 15
    assert.equal(south(d, 31.12).kind, 9.375)
    assert.equal(south(d, 32.95).kind, 0)
  }
  for (let i = 0; i < 16; i++) assert.equal(south(30.8, 15.3 + i * 3.94).kind, 9.375)
  assert.ok(south(30.8, 82).x < south(30.8, 65).x - 1)
  assert.ok(south(31.32, 4.2).x > south(31.32, 9).x + 1.5)
})
