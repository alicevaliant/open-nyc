import test from 'node:test'
import assert from 'node:assert/strict'
import { areas, neighborhood } from '../src/neighborhoods.js'
import { ORIGIN, TILE, constrain } from '../src/geo.js'
import { bundled } from '../src/data.js'

test('each of the 262 NYC planning targets has local ground and an aimed city view', () => {
  assert.equal(areas.length, 262)
  assert.equal(new Set(areas.map((a) => a.borough)).size, 5)
  for (const a of areas) {
    assert.equal(neighborhood(a.id.toLowerCase()), a)
    assert.ok(
      bundled(14, ORIGIN[0] + Math.floor(a.x / TILE), ORIGIN[1] + Math.floor(a.z / TILE)),
      a.name,
    )
    const { x, z, y, yaw, pitch } = a.view
    assert.ok(Math.abs(constrain({ ...a.view }).pitch - pitch) < 1e-6)
    const r = (y - 8) / Math.tan(pitch)
    assert.ok(Math.hypot(a.x - x - r * Math.sin(yaw), a.z - z + r * Math.cos(yaw)) < 0.01, a.name)
  }
  assert.equal(neighborhood('unknown'), undefined)
})
