import assert from 'node:assert/strict'
import test from 'node:test'
import { carnegie } from '../src/carnegie.js'
import { walkSurface } from '../src/blocks.js'
import { parkPoint } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { stride } from '../src/walk.js'

const mesh = carnegie()
const floor = walkSurface('carnegie', mesh)
const roof = indexSurface(mesh.position, mesh.index)
function at(u, v, surface = floor) {
  const { x, z } = parkPoint(u, v)
  return surface(x, z)
}

test('Cooper Hewitt retains the selectable shell and fits one detail batch', () => {
  const { position, index, buildings, detail, tint } = mesh
  assert.equal(buildings.length, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => 3 * i < position.length))
  assert.equal(index.length % 3, 0)
  assert.ok(index.length <= 18000 * 3)
})

test('Mansion chimneys rise above the mapped roof, leaving Fifth Avenue and both cross streets clear', () => {
  for (const u of [888.8, 902.4, 916]) for (const v of [2564.9, 2577.9]) assert.ok(at(u, v, roof) > 29)
  assert.ok(at(882, 2571, roof) > 23)
  assert.ok(at(927, 2558, roof) > 8) // rounded glass conservatory
  for (const [u, v] of [
    [873, 2571],
    [901, 2523],
    [901, 2590],
  ])
    assert.equal(at(u, v, roof), -Infinity)
})

test('Gates and railings pass at grade, with headroom beneath the suspended canopy', () => {
  for (let v = 2525; v < 2554; v += 0.5) assert.ok(Math.abs(at(906, v) + 0.78) < 0.05)
  assert.ok(at(899, 2526.4, roof) > -0.2)
  assert.ok(Math.abs(at(899, 2526.4) + 0.78) < 0.01)
  assert.ok(Math.abs(at(902.4, 2586) + 0.78) < 0.01)
  assert.ok(at(902.4, 2586, roof) > 5)
})

test('The terrace can be reached from the garden via fifteen risers', () => {
  for (let i = 0; i < 15; i++)
    assert.ok(Math.abs(at(890.01 + i * 0.36, 2558.4) - (-0.62 + i * 0.16)) < 0.001)
  const start = parkPoint(889, 2558.4),
    end = parkPoint(896, 2558.4)
  const walker = {
    ...start,
    y: at(889, 2558.4) + 1.68,
    yaw: Math.atan2(end.x - start.x, start.z - end.z),
  }
  for (let i = 0; i < 20; i++) stride(walker, floor, 1, 0, 0.35)
  assert.ok(Math.hypot(walker.x - end.x, walker.z - end.z) < 0.01)
  assert.ok(Math.abs(walker.y - 3.3) < 0.01)
})
