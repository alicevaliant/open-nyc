import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { rad } from '../src/geo.js'
import { mallart } from '../src/mallart.js'
import { parkIndex, readPark } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'

const park = readPark(gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))))
const { ground } = park
const { position, index, walkIndex, tint, detail } = mallart(ground)
const solid = indexSurface(position, walkIndex)
const surface = (x, z) => solid(x, z, ground(x, z))
const sites = [
  // POI, total height from Parks, clear path approach eight metres away
  [2660.8, -6218.65, 5.46, -62, -11, 20.8],
  [2644.06, -6262.55, 4.52, -73, -8, 20.8],
  [2663.07, -6256.67, 5.49, 107, -11, 20.8],
  [2680.27, -6315.06, 4.09, 106, -7, 20.4],
]

test('Literary Walk: packed mesh and stone-only collision indices stay bounded', () => {
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 28000 * 3)
  assert.ok(walkIndex instanceof Uint32Array && walkIndex.length < 1000 * 3)
  for (const ids of [index, walkIndex]) {
    assert.equal(ids.length % 3, 0)
    assert.ok(ids.every((i) => 3 * i < position.length))
  }
  let cursor = 0
  for (let i = 0; i < index.length; i += 3) {
    if (
      index[i] === walkIndex[cursor] &&
      index[i + 1] === walkIndex[cursor + 1] &&
      index[i + 2] === walkIndex[cursor + 2]
    )
      cursor += 3
  }
  assert.equal(cursor, walkIndex.length)
})

test('Literary Walk: four full-height monuments, foundations below grade, no invisible walls on approach', () => {
  for (const [cx, cz, height, bearing, pitch, deck] of sites) {
    let top = -Infinity,
      base = Infinity
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i],
        y = position[i + 1],
        z = position[i + 2]
      if (Math.hypot(cx - x, cz - z) > 3) continue
      top = Math.max(top, y - ground(cx, cz))
      base = Math.min(base, y - ground(x, z))
    }
    assert.ok(Math.abs(top - height) < 0.04)
    assert.ok(base < -0.25)
    const obstruction = solid(cx, cz) - ground(cx, cz)
    assert.ok(obstruction > 1.8 && obstruction < height - 1.8)
    const yaw = bearing * rad,
      x = +(cx - Math.sin(yaw) * 8).toFixed(2),
      z = +(cz + Math.cos(yaw) * 8).toFixed(2)
    assert.equal(park.surface[parkIndex(x, z)], 6)
    const visitor = landing(
      [],
      { x, z, streetView: { entry: true, yaw, pitch: pitch * rad, deck } },
      surface,
    )
    assert.ok(visitor)
    for (let i = 0; i < 16; i++) stride(visitor, surface, 1, 0, 0.5)
    const distance = Math.hypot(visitor.x - cx, visitor.z - cz)
    assert.ok(distance > 0.65 && distance < 2.5)
    assert.ok(visitor.y < deck + 2.2)
  }
})
