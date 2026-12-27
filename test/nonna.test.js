import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { nonna } from '../src/nonna.js'
import { decode, features } from '../src/tiles.js'

const { position, detail, tint, index } = nonna()

// Measure from the physical right corner, not the centered generic shop pin.
const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4828-6160.gz', import.meta.url))),
)
const building = [...features(tile.building)].find((f) => f.id === 33648460)
const [right, left] = building
  .loadGeometry()
  .find((r) => r[0].x === 3448 && r[0].y === 1480 && r[1].x === 3436)
const scale = TILE / building.extent
const dx = (right.x - left.x) / right.dist(left),
  dz = (right.y - left.y) / right.dist(left)
const points = Array.from({ length: position.length / 3 }, (_, i) => {
  const x = position[i * 3] - 4 * TILE - right.x * scale,
    z = position[i * 3 + 2] - right.y * scale
  return {
    along: -dx * x - dz * z,
    depth: dx * z - dz * x,
    h: position[i * 3 + 1] + 0.68,
    kind: detail[i * 3 + 2],
  }
})

test('66-33R occupies only the right shop and leaves its entrance and Fresh Pond sidewalk clear', () => {
  assert.ok(index.length / 3 <= 5100)
  assert.ok(index.every((i) => i < points.length))
  assert.equal(tint.length, position.length)
  assert.equal(detail.length, position.length)
  for (const { along, depth, h } of points) {
    assert.ok(along > 0 && along < (right.dist(left) * scale) / 2)
    assert.ok(h >= -0.001 && h < 4)
    assert.ok(depth > -0.03 && depth < 1)
    if (along > 3.67 && h < 2.2) assert.ok(depth < 0.33, 'keep the buckets away from the door')
  }
  for (const side of [1, 3])
    assert.ok(
      points.some(({ along, depth, h }) => Math.abs(along - side) < 0.4 && depth > 0.7 && h < 0.001),
      'ground-level pails',
    )
  assert.ok(
    points.some(({ h, depth }) => h > 1.1 && depth > 0.4 && depth < 0.6 && h < 1.3),
    'raised cut flowers',
  )
})

test('lit name crosses the fascia above two arched glass openings', () => {
  const letters = points.filter(({ kind, h, depth }) => kind === 9 && h > 3.1 && h < 3.71 && depth > 0.3)
  assert.ok(letters.some((p) => p.along < 1) && letters.some((p) => p.along > 4))
  for (const side of [1.9, 4.06])
    assert.ok(
      points.some(({ kind, h, along }) => kind === 9.25 && h > 2.55 && Math.abs(along - side) < 0.3),
    )
  assert.ok(
    points.some(({ kind, h, depth }) => kind === 9 && h > 3.74 && depth > 0.58),
    'sign lighting',
  )
})
