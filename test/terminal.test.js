import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { TILE, ORIGIN } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { terminal } from '../src/terminal.js'
import { decode, features } from '../src/tiles.js'

const { position, index, detail, tint } = terminal()

test('Grand Central is one bounded detail batch with luminous glazing and dial', () => {
  assert.ok(index.length < 18000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.every((n, i) => Number.isFinite(n) && (i % 3 !== 2 || n === 0 || n === 9)))
  for (const [lo, hi] of [
    [3, 6],
    [12, 25],
    [40, 45],
  ])
    assert.ok(
      detail.some((n, i) => i % 3 === 2 && n === 9 && position[i - 1] > lo && position[i - 1] < hi),
    )
})

// Use the actual grouped tile ring, not an approximate longitude or the
// module's local transform. Project its south elevation into the x/z plane
// so a surface query returns the depth of the frontmost relief.
const tile = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
const layers = decode(gunzipSync(readFileSync(tile)))
const f = [...features(layers.building)].find((f) => f.id === 2651492860)
const ring = f.loadGeometry().find(([p]) => p.x === 811 && p.y === 2868)
const door = ring[0],
  west = ring[1],
  east = ring.at(-2)
const x0 = (4825 - ORIGIN[0] + door.x / f.extent) * TILE,
  z0 = (6157 - ORIGIN[1] + door.y / f.extent) * TILE,
  angle = Math.atan2(east.y - west.y, east.x - west.x)
const local = new Float32Array(position.length)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0,
    z = position[i + 2] - z0
  local[i] = x * Math.cos(angle) + z * Math.sin(angle)
  local[i + 1] = z * Math.cos(angle) - x * Math.sin(angle)
  local[i + 2] = position[i + 1] + 0.68
}

test('south elevation hugs the shell at grade and leaves the sidewalk open', () => {
  for (let i = 0; i < local.length; i += 3) {
    const x = local[i],
      d = local[i + 1],
      height = local[i + 2]
    assert.ok(x > -58 && x < 61)
    assert.ok(d > -0.25 && d < 5.6)
    if (height < 3) assert.ok(d < 1.3)
    if (height > f.properties.render_height + 1) assert.ok(Math.abs(x) < 7)
  }
})

test('three tall recesses, ten engaged shafts and a central clock above the entrance', () => {
  const depth = indexSurface(local, index)
  for (const x of [-28, 0, 28]) {
    assert.ok(depth(x, 19) > 0.4 && depth(x, 19) < 1)
    assert.ok(depth(x, 31.1) > 1)
  }
  for (const side of [-1, 1]) for (const x of [8, 11, 17, 20, 36]) assert.ok(depth(side * x, 19) > 2)
  assert.ok(depth(0, 5.75) > 3.7)
  assert.ok(depth(0, 43.4) > 5)
  assert.ok(depth(0, 53.5) > 4)
})
