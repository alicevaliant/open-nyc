import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { project, rad } from '../src/geo.js'
import { squareSeats } from '../src/square-seats.js'
import seats from '../src/square-seats.json' with { type: 'json' }

const data = squareSeats()

test('seating fits the static mesh budget and the walkable park grade', () => {
  const { position, index, tint, detail } = data
  assert.ok(index.length > 0 && index.length < 45000 * 3)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(tint.length, position.length)
  assert.equal(detail.length, position.length)
  assert.ok(position.every(Number.isFinite))
  for (let i = 1; i < position.length; i += 3) assert.ok(position[i] > -0.96 && position[i] < 0.08)
})

test('all in-park fixtures retained, with the plaza ring facing inward', () => {
  assert.equal(seats.benches.length, 394)
  assert.equal(seats.benches.filter((bench) => !bench[5]).length, 4)
  assert.equal(seats.granite.length, 8)
  assert.equal(seats.picnic.length, 8)
  assert.equal(seats.chess.length, 18)
  const center = project(-73.99745165, 40.7308228)
  let ring = 0
  for (const [lon, lat, a] of seats.benches) {
    const { x, z } = project(lon, lat)
    const dx = x - center.x,
      dz = z - center.z
    if (Math.hypot(dx, dz) < 35) {
      ring++
      assert.ok(dx * Math.sin(a * rad) - dz * Math.cos(a * rad) > 33)
    }
  }
  assert.equal(ring, 38)
})

test('southwest table has an alternating 8×8 board and two lower seats across it', () => {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(data.position, 3))
  geo.setIndex(new BufferAttribute(data.index, 1))
  const model = new Mesh(geo, new MeshBasicMaterial({ side: DoubleSide }))
  const [lon, lat, angle] = seats.chess.find(([x, y]) => x === -73.9991528 && y === 40.7311848)
  const { x, z } = project(lon, lat)
  assert.ok(Math.hypot(x - 401.05, z + 1917.99) < 0.02)
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  function height(u, v) {
    const eye = new Vector3(x + c * u - s * v, 1, z + s * u + c * v)
    return new Raycaster(eye, new Vector3(0, -1, 0)).intersectObject(model)[0].point.y
  }
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const y = height((i - 3.5) * 0.072, (j - 3.5) * 0.072)
      assert.ok(Math.abs(y - ((i + j) % 2 ? -0.085 : -0.081)) < 0.001)
    }
  for (const v of [-0.75, 0.75]) assert.ok(Math.abs(height(0, v) + 0.385) < 0.001)
})
