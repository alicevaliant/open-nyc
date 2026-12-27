import assert from 'node:assert/strict'
import test from 'node:test'
import { amnh } from '../src/amnh.js'
import { walkSurface } from '../src/blocks.js'
import { parkPoint } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { stride } from '../src/walk.js'

const mesh = amnh()
const floor = walkSurface('amnh', mesh)
const roof = indexSurface(mesh.position, mesh.index)
function at(u, v = 1616, sample = floor) {
  const { x, z } = parkPoint(u, v)
  return sample(x, z)
}

test('Museum front stays within one finite detail batch with luminous accents', () => {
  const { position, index, tint, detail, buildings } = mesh
  assert.equal(index.length % 3, 0)
  assert.ok(index.length < 60000)
  assert.equal(buildings.length, 0) // keep the original selectable museum
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(index.every((i) => 3 * i < position.length))
  assert.ok(detail.every((d, i) => Number.isFinite(d) && (i % 3 !== 2 || d === 0 || d === 9)))
  assert.ok(detail.some((d, i) => i % 3 === 2 && d === 9))
})

test('Roosevelt Memorial overlays the four mapped piers and both corner towers, clear of CPW', () => {
  for (const v of [1600.5, 1608, 1623.5, 1631.2]) assert.ok(at(-21.6, v, roof) > 46)
  assert.ok(at(-37.25, 1537.2, roof) > 55)
  assert.ok(at(-40.9, 1694.8, roof) > 55)
  assert.equal(at(-6, 1616, roof), -Infinity)
})

test('All 20 risers lead to the bronze doors, not the overhead arch', () => {
  for (let i = 0; i < 20; i++) assert.ok(Math.abs(at(-12.18 - i * 0.36) - (-0.52 + 0.16 * i)) < 0.001)
  const start = parkPoint(-9, 1616),
    goal = parkPoint(-22, 1616)
  const yaw = Math.atan2(goal.x - start.x, start.z - goal.z)
  const walker = { ...start, y: at(-9) + 1.68, yaw }
  for (let i = 0; i < 26; i++) stride(walker, floor, 1, 0, 0.5)
  assert.ok(Math.hypot(walker.x - goal.x, walker.z - goal.z) < 0.01)
  assert.ok(Math.abs(walker.y - 4.2) < 0.01)
  assert.ok(at(-22, 1616, roof) > 46)
  assert.ok(at(-19.5, 1623.5) > 3) // column plinth blocks the walker
  assert.ok(at(-23.2) > 3) // solid bronze kick plate
})
