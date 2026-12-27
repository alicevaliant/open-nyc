import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { belvedere } from '../src/belvedere.js'
import { readPark } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'

const { ground } = readPark(
  gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))),
)
const { position, index, tint, detail, walkIndex } = belvedere(ground)
const hit = indexSurface(position, walkIndex),
  surface = (x, z) => hit(x, z, ground(x, z))

test('Belvedere is one bounded batch with solid triangles drawn from its own geometry', () => {
  assert.ok(index.length <= 35000 * 3)
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, position.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(walkIndex instanceof Uint32Array && walkIndex.length < index.length)
  let next = 0
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3
    const x = position[b] - position[a],
      y = position[b + 1] - position[a + 1],
      z = position[b + 2] - position[a + 2]
    const r = position[c] - position[a],
      s = position[c + 1] - position[a + 1],
      t = position[c + 2] - position[a + 2]
    assert.ok(
      Math.hypot(x * s - y * r, y * t - z * s, z * r - x * t) > 1e-6,
      'valid indices and nonzero area',
    )
    if (
      walkIndex[next] === index[k] &&
      walkIndex[next + 1] === index[k + 1] &&
      walkIndex[next + 2] === index[k + 2]
    )
      next += 3
  }
  assert.equal(next, walkIndex.length)
})

// Exercise the actual 28 cm footprint and step limits over both approaches.
function walk([x, z], [u, v]) {
  const p = { x, z, yaw: Math.atan2(u - x, z - v), y: surface(x, z) + 1.68 }
  for (let distance = Math.hypot(x - u, z - v); distance > 0; distance -= 0.25)
    stride(p, surface, 1, 0, Math.min(0.25, distance))
  assert.ok(Math.hypot(p.x - u, p.z - v) < 0.01)
  return p.y - 1.68
}

test('both routes reach the raised terrace and the northwest overlook under the timber roof', () => {
  const stairs = [2935.758, -7305.808],
    top = [2929.455, -7294.438],
    plaza = [2935.621, -7291.02],
    pavilion = [2941.924, -7302.39],
    overlook = [2943.378, -7305.014]
  const deck = walk(stairs, top)
  assert.ok(deck - ground(...stairs) > 2.6)
  assert.equal(walk(top, plaza), deck)
  assert.equal(walk(plaza, pavilion), deck)
  assert.ok(indexSurface(position, index)(...pavilion) > deck + 3)
  assert.equal(walk(pavilion, overlook), deck)
  assert.equal(walk([2934.814, -7272.03], [2941.359, -7283.838]), deck)
  assert.ok(Math.abs(walk(top, stairs) - ground(...stairs)) < 0.01)
})

test('castle approach clears the parapets, then stops at the stone building', () => {
  const entry = {
    x: 2939.639,
    z: -7284.448,
    streetView: { entry: true, deck: 39.54, yaw: (104 * Math.PI) / 180, pitch: (-16 * Math.PI) / 180 },
  }
  const p = landing([], entry, surface)
  assert.ok(p && Math.abs(p.y - 41.22) < 0.01)
  const door = [2953.38, -7277.06]
  const deck = walk([2940.173, -7284.381], door)
  assert.ok(surface(2954.605, -7276.381) > deck + 7)
})
