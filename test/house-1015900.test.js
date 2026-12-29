import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1015900.json' with { type: 'json' }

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

test('390 Fifth Avenue: four tiers of six recessed sash under a double-height order', () => {
  for (const y of [14, 19, 24.2, 27]) {
    for (const x of [2.65, 5.57, 8.49, 11.4, 14.32, 17.24]) {
      close(front(x, y).depth, 0.28)
      assert.equal(front(x, y).kind, 9.375)
    }
    close(front(4.04, y).depth, 0)
  }
  close(front(10, 22.18).depth, -1.29)
  close(front(5.6, 32.4).depth, 0.16)
  close(front(5.6, 35.5).depth, 0.16)
  close(front(5.6, 39.61).depth, -2.05)
})

test('West 36th: open to the glazed backs of six arches; stepped roof behind Fifth', () => {
  const side = (depth, h) => probe([28, h, depth], [-1, 0, 0])
  for (const d of [12.72, 19.56, 26.4, 33.24, 40.08, 46.92]) {
    assert.equal(side(d, 8.4).kind, 9.25)
    assert.equal(side(d, 11.3).kind, 0)
  }
  close(roof(8, 4), 38.685)
  close(roof(8, 13), 42.545)
  close(roof(-3, 42), 44.18)
  assert.equal(roof(-3, 27), undefined)
})
