import test from 'node:test'
import assert from 'node:assert/strict'
import { places, rad } from '../src/geo.js'
import { starts } from '../glide/flight.js'
import { heading, landmarks } from '../glide/minimap.js'

test('compass follows clockwise yaw through north and across the wrap', () => {
  assert.equal(heading(0), 'N 000°')
  assert.equal(heading(90 * rad), 'E 090°')
  assert.equal(heading(-Math.PI), 'S 180°')
  assert.equal(heading(-49 * rad), 'NW 311°')
  assert.equal(heading(359.9 * rad), 'N 000°')
})

test('map stays north-up and keeps true distances at both ranges', () => {
  const point = places.find((p) => p.name === 'Brooklyn Bridge')
  const origin = landmarks(point, 0.05)[0]
  assert.equal(origin.distance, 0)
  for (const scale of [0.05, 0.025]) {
    const player = { x: point.x - 300, z: point.z + 400, yaw: Math.PI }
    const pin = landmarks(player, scale).find((p) => p.name === point.name)
    assert.equal(pin.x, origin.x + 300 * scale)
    assert.equal(pin.y, origin.y - 400 * scale)
    assert.equal(pin.distance, 500)
  }
})

test('starts have a local landmark even when the background map cannot load', () => {
  for (const start of starts) {
    const nearest = landmarks(start, 0.05)[0]
    assert.ok(nearest.distance < 300, start.name)
  }
  const street = starts.find((p) => p.street)
  assert.equal(landmarks(street, 0.05)[0].name, 'Empire State Building')
})
