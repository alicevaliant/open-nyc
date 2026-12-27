import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { apollo } from '../src/apollo.js'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'

const { index, position, detail, tint } = apollo()

test('Apollo fits one finite, untextured detail batch', () => {
  assert.ok(index.length > 0 && index.length < 20000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0 || v === 9)))
  assert.ok(index.every((i) => 3 * i < position.length))
})

test('The overlay fits 125th Street, clears the approach and lights both sides of the blade', () => {
  const tile = readFileSync(new URL('../public/harbor/14-4826-6154.gz', import.meta.url))
  const { building } = decode(gunzipSync(tile))
  const shell = [...features(building)].find((f) => f.id === 35715840)
  const [east, west] = shell.loadGeometry().find(([p]) => p.x === 1846 && p.y === 973)
  const scale = TILE / shell.extent
  const dx = (east.x - west.x) * scale,
    dz = (east.y - west.y) * scale,
    width = Math.hypot(dx, dz)
  const x0 = 2 * TILE + (scale * (west.x + east.x)) / 2,
    z0 = -6 * TILE + (scale * (west.y + east.y)) / 2
  const letters = [[], []]
  let left = Infinity,
    right = -Infinity,
    bulbVertices = 0
  for (let k = 0; k < index.length; k++) {
    const i = index[k] * 3
    const x = position[i] - x0,
      z = position[i + 2] - z0,
      h = position[i + 1] + 0.68
    const u = (x * dx + z * dz) / width,
      d = (z * dx - x * dz) / width
    left = Math.min(left, u)
    right = Math.max(right, u)
    if (h < 3.4) assert.ok(d < 0.85, 'only shallow details at walking height')
    if (d > 5.7 && detail[i + 2] === 9 && tint[i] === 255) bulbVertices++
    // Exclude the neon edge trim; only the raised channel letters extend
    // more than 20 cm to either side of the blade centerline.
    if (k % 3 === 0 && h > 11 && detail[i + 2] === 9 && Math.abs(u + 3.65) > 0.2) {
      const ys = [h, position[3 * index[k + 1] + 1] + 0.68, position[3 * index[k + 2] + 1] + 0.68]
      letters[u < -3.65 ? 0 : 1].push([Math.min(...ys), Math.max(...ys)])
    }
  }
  assert.ok(Math.abs(left + width / 2) < 0.01 && Math.abs(right - width / 2) < 0.01)
  assert.ok(bulbVertices > 100)
  for (const spans of letters) {
    let top = 0,
      count = 0
    for (const [lo, hi] of spans.sort(([a], [b]) => a - b)) {
      if (lo > top + 0.1) count++
      top = Math.max(top, hi)
    }
    assert.equal(count, 6)
    assert.ok(top > shell.properties.render_height)
  }
})
