import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { columbus, columbusClearing } from '../src/columbus.js'
import { places, unlisted, rad, TILE } from '../src/geo.js'
import { shellFor } from '../src/inventory.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'

const batch = columbus()
const solid = indexSurface(batch.position, batch.index)
const walk = walkSurface('columbus', batch)
const tiles = [4824, 4825].map((tx) => {
  const tile = decode(
    gunzipSync(readFileSync(new URL(`../public/harbor/14-${tx}-6156.gz`, import.meta.url))),
  )
  const replacement = shellFor(`${tx},6156`)
  const layers = buildLayers(tile, tx, 6156, () => null, undefined, undefined, { replacement }).map(
    (b) => indexSurface(b.position, b.index),
  )
  return { tx, tile, replacement, layers }
})
const city = tiles.flatMap((t) => t.layers)
const base = (x, z) => city.reduce((h, f) => f(x, z, h), -2)
const sample = (x, z) => walk(x, z, base(x, z))
const cx = 1857,
  cz = -6025.85
const polar = (r, a) => [cx + r * Math.cos(a * rad), cz + r * Math.sin(a * rad)]

test('Columbus replaces both copies of the monument and all three mapped lakes, not nearby streets', () => {
  for (const { tx, tile, replacement } of tiles) {
    const poi = [...features(tile.poi)].find((f) => f.id === 6089474522)
    const [[p]] = poi.loadGeometry()
    assert.ok(Math.abs((tx - 4824 + p.x / poi.extent) * TILE - cx) < 0.01)
    assert.ok(Math.abs((-4 + p.y / poi.extent) * TILE - cz) < 0.01)
    const ids = new Set([
      6089474522, 2598881012, 2598880992, 2598880982, 2598880972, 2598880962, 2598880952,
    ])
    for (const f of features(tile.building)) {
      if (!ids.delete(f.id)) continue
      assert.equal(replacement(f.id, f.loadGeometry()[0][0], f.extent), false)
    }
    assert.equal(ids.size, 0)
  }
  assert.ok(base(cx, cz) < 0)
  for (const a of [87, 195, 320]) {
    assert.ok(base(...polar(18, a)) < 0)
    assert.ok(solid(...polar(18, a)) > -0.6)
    assert.ok(columbusClearing(...polar(26, a)))
    assert.ok(!columbusClearing(...polar(35, a)))
    assert.equal(solid(...polar(35, a)), -Infinity)
  }
})

test('A 76-foot monument with three paired rostra and the standing marble figure above the walk mask', () => {
  const { position, index, walkIndex, detail, tint } = batch
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => 3 * i + 2 < position.length))
  assert.ok(index.length / 3 < 40000)
  assert.ok(walkIndex.length < index.length)
  assert.ok(Math.abs(solid(cx, cz) + 0.69 - 76 * 0.3048) < 0.01)
  assert.ok(Math.abs(sample(cx, cz) - 2.835) < 0.01)
  for (const side of [-1, 1]) {
    const prows = new Set()
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i] - cx,
        z = position[i + 2] - cz,
        y = position[i + 1] + 0.69
      if (y > 9 && y < 17 && side * (x * 0.87462 + z * 0.4848) > 1.36) prows.add(Math.round(y))
    }
    assert.deepEqual([...prows].sort(), [11, 13, 15])
  }
  // Globe projects out from the south face, bronze eagle from the north.
  assert.ok(solid(...polar(2.38, 105)) > 4.7)
  assert.ok(solid(...polar(1.95, 299)) > 4.7)
})

test('The portrait faces the statue with one elbow raised and the opposite hand low', () => {
  const { view } = unlisted.find((p) => p.slug === 'columbus')
  const dx = cx - view.x,
    dz = cz - view.z
  const aim = Math.atan2(dx, -dz)
  assert.ok(Math.abs(view.yaw - aim) < 0.01)
  const target = view.y - Math.tan(view.pitch) * Math.hypot(dx, dz)
  assert.ok(target > 19 && target < 22)
  // Outstretched right hand over the tiller, bent left elbow at the waist.
  const hand = solid(...polar(0.92, 221)),
    elbow = solid(...polar(0.85, 35))
  assert.ok(hand > 20 && hand < 20.4)
  assert.ok(elbow > 21 && elbow < 21.5)
})

test('The registered landing looks up the southwest passage and reaches the steps', () => {
  const spot = places.find((p) => p.walk === 'columbus')
  const p = landing([], spot, sample)
  assert.equal(p.x, spot.x)
  assert.equal(p.z, spot.z)
  assert.ok(Math.abs(p.y - 0.99) < 0.01)
  assert.ok(p.pitch < 0)
  for (let i = 0; i < 18; i++) stride(p, sample, 1, 0, 1)
  assert.ok(Math.abs(Math.hypot(p.x - cx, p.z - cz) - 8) < 0.02)
  assert.ok(Math.abs(p.y - 0.99) < 0.01)
})

test('Walk all three radial approaches from road tiles to stone steps, but not into pedestal or basins', () => {
  for (const a of [28, 139, 254]) {
    const [x, z] = polar(48, a)
    const p = { x, z, y: sample(x, z) + 1.68, yaw: (a - 90) * rad }
    for (let i = 0; i < 40; i++) stride(p, sample, 1, 0, 1)
    assert.ok(Math.abs(Math.hypot(p.x - cx, p.z - cz) - 8) < 0.01)
    for (let i = 0; i < 7; i++) stride(p, sample, 1, 0, 1)
    assert.ok(Math.abs(p.y - 1.759) < 0.01)
    assert.ok(Math.hypot(p.x - cx, p.z - cz) > 3.9)
  }
  for (const a of [87, 195, 320]) {
    const [x, z] = polar(9, a)
    const p = { x, z, y: sample(x, z) + 1.68, yaw: (a + 90) * rad }
    for (let i = 0; i < 8; i++) stride(p, sample, 1, 0, 1)
    assert.ok(Math.hypot(p.x - cx, p.z - cz) < 14)
  }
})
