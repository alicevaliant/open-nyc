import test from 'node:test'
import assert from 'node:assert/strict'
import { libertyPark } from '../src/liberty-park.js'
import { indexSurface } from '../src/surfaces.js'
import { walkSurface } from '../src/blocks.js'
import { stride } from '../src/walk.js'

const mesh = libertyPark(),
  surface = walkSurface('libertyPark', mesh),
  roof = indexSurface(mesh.position, mesh.index)
const c = Math.cos(0.533),
  s = Math.sin(0.533)
function point(x, z) {
  return { x: -873 + c * x - s * z, z: 353 + s * x + c * z }
}

function climb(route) {
  const p = { ...point(...route[0]), y: 1 }
  for (const stop of route.slice(1)) {
    const q = point(...stop)
    const distance = Math.hypot(q.x - p.x, q.z - p.z)
    p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
    for (let i = 0; i < distance; i++) stride(p, surface, 1, 0, Math.min(1, distance - i))
    assert.ok(
      Math.hypot(q.x - p.x, q.z - p.z) < 0.01,
      `blocked before ${stop} at ${p.x},${p.z}, y=${p.y}`,
    )
  }
  assert.ok(Math.abs(p.y - 9.6) < 0.01)
}

test('the raised garden and shrine stay inside the district budget and off surrounding streets', () => {
  const { position, detail, index, tint } = mesh
  assert.equal(index.length % 3, 0)
  assert.ok(index.length < 18000 * 3)
  assert.ok(index.every((v) => v * 3 < position.length))
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  const dome = point(113, 17)
  assert.ok(roof(dome.x, dome.z) > 29)
  assert.ok(Math.abs(surface(dome.x, dome.z) - 8.94) < 0.001)
  for (const [x, z] of [
    [36, -16],
    [98, -11],
    [158, 20],
    [163, 40],
    [69, 41],
  ]) {
    const p = point(x, z)
    assert.equal(roof(p.x, p.z), -Infinity)
  }
})

test('both Liberty stairs and the rear flight reach the deck, lookout and church forecourt', () => {
  climb([
    [0, 0.5],
    [23.5, 0.5],
    [23.5, 7],
    [48, 6.5],
    [48, 4.2],
    [82, 5],
    [91, 8.5],
    [91, 17],
    [94, 17],
  ])
  climb([
    [16, 33],
    [53, 33],
  ])
  climb([
    [138, 5.7],
    [99, 5.7],
    [91, 12],
    [91, 17],
  ])
})

test('Greenwich approach turns on three landings, meeting the deck beside the church', () => {
  climb([
    [137.75, 2],
    [137.75, 41.25],
    [135.25, 41.25],
    [135.25, 8.75],
    [132.75, 8.75],
    [132.75, 41.25],
    [130.25, 41.25],
    [130.25, 8.75],
    [124, 8.75],
  ])
})
