import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { rad } from '../src/geo.js'
import { jackie } from '../src/jackie.js'
import { indexSurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'

const batch = jackie()
const park = walkSurface('jackie', batch)
const tile = buildTile(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6153.gz', import.meta.url))),
  4826,
  6153,
)
const layers = tile.map((b) => indexSurface(b.position, b.index))
const base = (x, z) => layers.reduce((h, q) => q(x, z, h), -2)
const sample = (x, z) => park(x, z, base(x, z))
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad)
function at(u, v, deck, yaw = -61, pitch = -9) {
  const x = 5154 + c * u - s * v,
    z = -12285 + s * u + c * v
  const p = landing(
    [],
    { x, z, streetView: { yaw: yaw * rad, pitch: pitch * rad, entry: true, deck } },
    sample,
  )
  assert.equal(p?.x, x)
  assert.equal(p.z, z)
  return p
}
function go(p, heading, distance) {
  const { x, z } = p
  p.yaw = heading * rad
  for (let i = 0; i < distance; i++) stride(p, sample, 1, 0, 1)
  assert.ok(
    Math.hypot(p.x - x, p.z - z) > distance - 0.12,
    `obstruction heading ${heading} from ${x},${z}`,
  )
}

test('Jackie Robinson detail fits the park between Bradhurst and Edgecombe', () => {
  const { position, tint, detail, index } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 28000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    const u = (x - 5154) * c + (z + 12285) * s,
      v = (z + 12285) * c - (x - 5154) * s
    assert.ok(u >= -36.3 && u < 37 && v >= -309 && v < 84 && y >= -2 && y < 28)
  }
})
test('The Bradhurst steps lead to the dance floor, stage wings and elevated trail', () => {
  const view = at(21.6, -116.3, 1.61, -81)
  go(view, -81, 13)
  const p = at(35, -144)
  go(p, -61, 19)
  go(p, 209, 47)
  go(p, -61, 11)
  go(p, 29, 12)
  assert.ok(Math.abs(p.y - 4.14) < 0.02)
  const high = at(35, -144)
  go(high, -61, 50)
  go(high, 29, 59)
  assert.ok(Math.abs(high.y - 6.34) < 0.02)
  go(high, -61, 21)
  assert.ok(high.y < 1.1)
  go(high, 119, 21)
  assert.ok(Math.abs(high.y - 6.34) < 0.02)
  const promenade = at(16, -109, 1.61)
  go(promenade, 29, 196)
  assert.ok(promenade.y < 1.1)
})
test('The south gate reaches the raised deck beside the tiled pool without crossing water', () => {
  const p = at(11, 48)
  go(p, -61, 17)
  go(p, 29, 6)
  go(p, 119, 21)
  go(p, 29, 76)
  assert.ok(Math.abs(p.y - 4.33) < 0.02)
  assert.equal(base(5154, -12285), 0)
  assert.ok(sample(5154, -12285) < 2.2)
})
