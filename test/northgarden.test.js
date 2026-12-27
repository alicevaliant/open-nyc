import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { project, rad } from '../src/geo.js'
import { northgarden } from '../src/northgarden.js'
import { readPark } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'

const { ground, trees } = readPark(
  gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))),
)
const batch = northgarden(ground)
const { x: X, z: Z } = project(-73.9519537, 40.7942626)
const at = (u, v) => [X + 0.48480078 * u + 0.87462461 * v, Z - 0.87462461 * u + 0.48480078 * v]
const walk = indexSurface(batch.position, batch.walkIndex)
const sample = (x, z) => walk(x, z, ground(x, z))

test('French garden fits its draw budget; only the pedestal, not the dancers, supplies footings', () => {
  const { position, index, tint, detail, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 35000)
  for (const indices of [index, walkIndex]) {
    assert.equal(indices.length % 3, 0)
    assert.ok(indices.every((k) => k * 3 + 2 < position.length))
  }
  const highest = indexSurface(position, index)
  const pool = walk(...at(2, 0)),
    pedestal = walk(...at(1, 0))
  assert.ok(Math.abs(pool - walk(...at(-2, -1))) < 0.001)
  assert.ok(Math.abs(pedestal - pool - 1.21) < 0.005)
  // Each head stands separately above the rim; no collision with spray or fabric.
  for (const [u, v] of [
    [-0.63, 0.43],
    [0.54, 0.48],
    [0.13, -0.75],
  ]) {
    const p = at(u, v),
      height = highest(...p) - pedestal
    assert.ok(height > 1.43 && height < 1.7)
    assert.ok(walk(...p) <= pedestal + 0.001)
  }
})

test('Fifth Avenue approach lands on stone and stops outside the oval coping', () => {
  const target = {
    x: 4389.61,
    z: -8940.76,
    streetView: { entry: true, yaw: -61 * rad, pitch: -1 * rad, deck: 0.58 },
  }
  const p = landing([], target, sample)
  assert.ok(p)
  assert.ok(trees.every((t) => Math.hypot(t.x - p.x, t.z - p.z) > 6))
  for (let i = 0; i < 7; i++) stride(p, sample, 1, 0, 1)
  const distance = Math.hypot(X - p.x, Z - p.z)
  assert.ok(distance > 3.22 && distance < 3.7)
})

test('all three elliptical paths are continuously walkable on the sloping survey', () => {
  for (const r of [5.8, 13.1, 22.45]) {
    const arc = (t) => at((r + 3) * Math.cos(t), r * Math.sin(t))
    const [x, z] = arc(0),
      p = { x, z, y: sample(x, z) + 1.68 }
    for (let i = 1; i <= 128; i++) {
      const [a, b] = arc((i * Math.PI) / 64)
      p.yaw = Math.atan2(a - p.x, p.z - b)
      stride(p, sample, 1, 0, Math.hypot(p.x - a, p.z - b))
      assert.ok(Math.hypot(p.x - a, p.z - b) < 0.01)
      assert.ok(p.y > ground(a, b) + 1.68)
    }
  }
})
