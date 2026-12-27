import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { memorial, inPool, poolCenters, poolCos, poolHalf, poolSin } from '../src/memorial.js'
import { indexSurface } from '../src/surfaces.js'
import { decode, features } from '../src/tiles.js'

const { position, detail, tint, index } = memorial()
const height = indexSurface(position, index)

test('both Memorial pools form a finite detail batch with lit parapets and falls', () => {
  assert.ok(index.length <= 18000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((n) => n * 3 < position.length))
  assert.ok(detail.every((n, i) => Number.isFinite(n) && (i % 3 !== 2 || n === 0 || n === 9)))
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9 && position[i - 1] > 0))
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9 && position[i - 1] < -8))
})

test('the rotated cutouts follow all eight mapped corners and spare the paths', () => {
  const tile = readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))
  const { water } = decode(gunzipSync(tile))
  const pools = [...features(water)].filter((f) => [6977221782, 6977221812].includes(f.id))
  assert.equal(pools.length, 2)
  for (const pool of pools) {
    const [cx, cz] = poolCenters[pool.id === 6977221782 ? 0 : 1]
    for (const p of pool.loadGeometry()[0]) {
      const dx = (p.x / water.extent - 1) * TILE - cx
      const dz = (p.y / water.extent) * TILE - cz
      // One tile sample is ~45 cm. Probe just inside and outside each corner.
      assert.ok(inPool(cx + dx * 0.985, cz + dz * 0.985))
      assert.ok(!inPool(cx + dx * 1.015, cz + dz * 1.015))
    }
  }
  assert.ok(!inPool(-778, 265))
  assert.ok(!inPool(-787.44, 231.62))
})

test('every side drops from bronze to basin to a square central void', () => {
  for (const [cx, cz] of poolCenters) {
    assert.ok(inPool(cx, cz))
    for (const [u, v] of [
      [poolCos, poolSin],
      [-poolSin, poolCos],
    ]) {
      for (const sign of [-1, 1]) {
        const at = (r) => [cx + sign * u * r, cz + sign * v * r]
        assert.ok(inPool(...at(poolHalf - 0.01)))
        assert.ok(!inPool(...at(poolHalf + 0.01)))
        assert.ok(inPool(...at(27.85), 27.9))
        assert.ok(!inPool(...at(28), 27.9))
        assert.equal(height(...at(28)), -Infinity)
        assert.ok(height(...at(27.85)) > 0)
        assert.ok(height(...at(27.2)) > height(...at(27.85)))
        assert.ok(Math.abs(height(...at(26.8)) + 0.715) < 0.01)
        for (const r of [20, 12, 6.3]) assert.ok(Math.abs(height(...at(r)) + 9.859) < 0.01)
        for (const r of [5.75, 0]) assert.ok(Math.abs(height(...at(r)) + 15.955) < 0.01)
      }
    }
  }
})
