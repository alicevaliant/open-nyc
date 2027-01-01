import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1087184.js'
import spec from '../../../surveys/1087184.json' with { type: 'json' }

function mesh(edge) {
  const m = new Batch()
  draw(m, spec)
  const { position, detail, index, overhangs } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring.slice(edge, edge + 2)
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const panes = [], lamps = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const p = [(dx * x + dz * z) / length, position[i + 1] + 0.68, (dx * z - dz * x) / length]
    // Keep the shop envelopes including both projecting fascias free of study detail.
    const [along, h, out] = p
    if (out > -0.005 && h < 4.14 && ((along > 3.2 && along < 10.77) || (along > 14.53 && along < 22.07))) {
      assert.fail(`overlap at ${p}`)
    }
    if (detail[i + 2] > 9.125) panes.push(p)
    if (detail[i + 2] === 9) lamps.push(p)
    position.set(p, i)
  }
  return { at: indexSurface(position, index), panes, lamps, position, index, overhangs }
}

test('422 W 42nd: replace only the bottom band and keep the canopy off the retained stack', () => {
  const { at, panes } = mesh(0)
  for (const [x, z] of [[4, -6], [11.8, -10], [20, -42]]) {
    assert.ok(Math.abs(at(x, z) - 4.68) < 0.002)
  }
  assert.ok(Math.abs(at(11.85, 1.4) - 5.15) < 0.004)
  for (const x of [8.76, 14.94]) assert.ok(Math.abs(at(x, 1.4) - 4.424) < 0.02)
  assert.equal(at(11.85, 2.64, -2), -2)
  assert.equal(at(15, 6, -2), -2)
  const doors = panes.filter(([x, y, z]) => x > 9.85 && x < 13.73 && y < 2.3 && Math.abs(z + 0.143) < 0.002)
  assert.equal(doors.length, 3 * 4)
})

test('422 W 42nd: suspended fan follows the measured arch, with a solid post and eight inclined lamps', () => {
  const { at, position, index, overhangs, lamps } = mesh(0)
  const below = position.slice(), walk = position.slice()
  for (let i = 1; i < position.length; i += 3) {
    below[i] *= -1
    walk[i] -= 0.68
  }
  const soffit = indexSurface(below, index)
  const street = indexSurface(walk, index, Infinity, overhangs)
  for (const [x, z, h] of spec.fit.laser.points) {
    assert.ok(Math.abs(at(x, z) - h) < 0.135)
    assert.equal(street(x, z, -0.68, -0.68), -0.68)
  }
  assert.ok(street(11.85, 2.01, -0.68, -0.68) > 4)
  // The same right-hand rib moves towards the post as it crosses the vault.
  for (const [x, z] of [[14.01, 0.5], [13.41, 1.75]]) {
    assert.ok(at(x, z) + soffit(x, z) > 0.17)
    assert.ok(at(x + 0.2, z) + soffit(x + 0.2, z) < 0.07)
  }
  assert.equal(lamps.length, 8 * 4)
  for (let i = 0; i < lamps.length; i += 4) {
    const [a, b, c] = lamps.slice(i, i + 3)
    assert.ok(Math.abs((a[0] + b[0]) / 2 - (9.05 + i * 0.2)) < 0.002)
    assert.ok(c[2] > b[2] + 0.05 && c[1] > b[1] + 0.1)
  }
})

test('422 W 42nd: case glass sits behind the pale rim beside the three door leaves', () => {
  const { position, index } = mesh(0)
  for (let i = 0; i < position.length; i += 3) {
    const h = position[i + 1]
    position[i + 1] = position[i + 2]
    position[i + 2] = h
  }
  const front = indexSurface(position, index)
  for (const y of [0.4, 1.6, 3.6]) {
    assert.ok(Math.abs(front(14.1, y) + 0.04) < 0.002)
    for (const x of [13.84, 14.37]) assert.ok(Math.abs(front(x, y) - 0.17) < 0.002)
  }
})
