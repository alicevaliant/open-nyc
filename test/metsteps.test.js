import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { metsteps } from '../src/metsteps.js'
import { parkPoint, readPark } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { stride } from '../src/walk.js'

const mesh = metsteps()
const surface = indexSurface(mesh.position, mesh.index)
function at(u, v = 1862.5) {
  const { x, z } = parkPoint(u, v)
  return surface(x, z)
}

test('Fifth Avenue front fits one finite batch with luminous details', () => {
  const { position, index, detail, tint } = mesh
  assert.ok(index.length < 20000 * 3)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.every((n, i) => Number.isFinite(n) && (i % 3 !== 2 || n === 0 || n === 9)))
  assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9))
})

test('Mapped plaza is level at both fountain courts and clear of Fifth Avenue', () => {
  const { ground } = readPark(
    gunzipSync(readFileSync(new URL('../public/central-park.gz', import.meta.url))),
  )
  for (const v of [1824, 1862.5, 1901]) {
    for (const u of [833, 842, 851]) {
      const { x, z } = parkPoint(u, v)
      assert.equal(ground(x, z), 0)
    }
    assert.ok(Math.abs(at(851, v) + 0.66) < 0.01)
    assert.equal(at(861, v), -Infinity)
    if (v !== 1862.5) {
      assert.ok(Math.abs(at(841.83, v) + 0.23) < 0.01)
      assert.ok(at(848.36, v) > at(841.83, v))
    }
  }
})

test('Walk from plaza to the doors on all 26 stone steps without gaps', () => {
  for (let i = 0; i < 26; i++) assert.ok(Math.abs(at(847.75 - i * 0.5) - (-0.49 + i * 0.17)) < 0.001)
  const start = parkPoint(854, 1862.5),
    goal = parkPoint(832, 1862.5)
  const yaw = Math.atan2(goal.x - start.x, start.z - goal.z)
  const walker = { ...start, y: at(854) + 1.68, yaw }
  for (let i = 0; i < 44; i++) stride(walker, surface, 1, 0, 0.5)
  assert.ok(Math.hypot(walker.x - goal.x, walker.z - goal.z) < 0.01)
  assert.ok(Math.abs(walker.y - 5.44) < 0.01)
  assert.ok(at(830) > 27)
})
