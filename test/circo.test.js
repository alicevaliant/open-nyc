import assert from 'node:assert/strict'
import test from 'node:test'
import { circo } from '../src/circo.js'

const { position, detail, tint, index } = circo()

test('Circo’s two exteriors fit in one finite detail batch', () => {
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.every((i) => 3 * i < position.length))
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 <= 5100)
})

test('The corner returns onto Hart Street, with lights on each face and clear walking lanes', () => {
  // Corner and adjacent vertices of building 33647440 in 14-4827-6160.
  const corner = [6801.142, 1386.75]
  function wall(x, z) {
    const dx = x - corner[0],
      dz = z - corner[1],
      length = Math.hypot(dx, dz)
    return (x, z) => [(x * dx + z * dz) / length, (z * dx - x * dz) / length]
  }
  const front = wall(6794.806, 1381.772),
    side = wall(6782.586, 1411.191)
  let marquee = 0,
    blade = 0,
    bakery = 0,
    glass = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - corner[0],
      z = position[i + 2] - corner[1],
      h = position[i + 1] + 0.68
    const [across, out] = front(x, z),
      [back, inside] = side(x, z)
    assert.ok(h >= -0.001 && h <= 9.05)
    const shallow = h < 2.25
    const onFront = across >= -0.23 && across <= 8.058 && out >= -0.001 && out <= (shallow ? 0.47 : 0.84)
    const onSide = back >= -0.001 && back <= 5.5 && inside <= 0.001 && -inside <= (shallow ? 0.32 : 0.51)
    assert.ok(onFront || onSide, `off wall: ${x}, ${h}, ${z}`)
    if (detail[i + 2] === 9.25 && onFront) glass++
    if (detail[i + 2] !== 9) continue
    if (h > 4.4 && onFront) blade++
    if (h > 3.4 && h < 4.3) {
      if (onFront) marquee++
      if (onSide) bakery++
    }
  }
  assert.ok(marquee > 100 && blade > 100 && bakery > 100 && glass >= 12)
})
