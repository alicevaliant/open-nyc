import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { ORIGIN, TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { parkLandmarks } from '../src/park-landmarks.js'

function positions(m) {
  return Array.from({ length: m.pos.length / 3 }, (_, i) => m.pos.slice(i * 3, i * 3 + 3))
}

test('bridge deck meets both mapped path ends and angel sits inside the pool', () => {
  const tile = new URL('../public/harbor/14-4825-6156.gz', import.meta.url)
  const layers = decode(gunzipSync(readFileSync(tile)))
  function geometry(layer, id) {
    const f = [...features(layer)].find((f) => f.id === id)
    return f
      .loadGeometry()[0]
      .map((p) => [
        (4825 - ORIGIN[0] + p.x / f.extent) * TILE,
        (6156 - ORIGIN[1] + p.y / f.extent) * TILE,
      ])
  }
  const ground = (x, z) => 4 + 0.02 * (z + 6800)
  const m = new Batch()
  parkLandmarks(m, ground)
  const points = positions(m)
  const [a, b] = geometry(layers.transportation_name, 3067713732)
  for (const [x, z] of [a, b]) {
    const corners = points.filter(
      ([u, y, v]) => Math.hypot(u - x, v - z) < 2.65 && Math.abs(y - ground(x, z)) < 0.2,
    )
    assert.ok(corners.some(([u]) => u < x - 2))
    assert.ok(corners.some(([u]) => u > x + 2))
  }
  const [cx, cz] = geometry(layers.poi, 9586358282)[0]
  assert.ok(points.some(([x, y, z]) => Math.hypot(x - cx, z - cz) < 0.6 && y > ground(cx, cz) + 7.5))
})

test('landmarks append a bounded, valid detail mesh and follow terrain elevation', () => {
  const m = new Batch(),
    raised = new Batch()
  m.vertex(0, 0, 0, 0)
  parkLandmarks(m, () => 0)
  parkLandmarks(raised, () => 6)
  assert.ok(m.indices.length < 30000)
  assert.ok(m.indices.every((i) => i >= 1 && i < m.pos.length / 3))
  const tags = m.detail.filter((_, i) => i % 3 === 2)
  assert.equal(tags.filter((v) => v === -7).length, 144 * 4)
  assert.ok(tags.every((v) => v === 0 || v === -7))
  for (let i = 0; i < raised.pos.length; i++) {
    const delta = raised.pos[i] - m.pos[i + 3]
    assert.ok(Math.abs(delta - (i % 3 === 1 ? 6 : 0)) < 1e-6)
  }
})
