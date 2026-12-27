import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { brooklynBridge } from '../src/brooklyn-bridge.js'
import { indexSurface } from '../src/surfaces.js'

const m = new Batch()
// Harbor models share one batch; earlier models must not be referenced.
m.vertex(0, 0, 0, 0)
brooklynBridge(m)
const { position, detail, tint, index } = m.pack()
const span = Math.hypot(336, 352)
const along = new Vector3(336 / span, 0, 352 / span)
const surface = indexSurface(position, index)
function height(a, b) {
  return surface(638 + a * along.x - b * along.z, 920 + a * along.z + b * along.x, -2)
}

test('the resident bridge appends a bounded, non-degenerate mesh', () => {
  assert.ok(index.length / 3 <= 12000)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i > 0 && i < position.length / 3))
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(position, 3 * index[i])
    b.fromArray(position, 3 * index[i + 1])
    c.fromArray(position, 3 * index[i + 2])
    const area = b.sub(a).cross(c.sub(a)).length() / 2
    assert.ok(Number.isFinite(area) && area > 1e-6, `triangle ${i / 3}`)
  }
})

test('the elevated walk splits at each tower and the roadway descends to both approaches', () => {
  assert.equal(height(0, 20), -2)
  assert.ok(Math.abs(height(0, 8) - 43) < 1e-3)
  assert.ok(height(0, 1) > 47)
  for (const side of [-1, 1]) {
    const tower = (side * span) / 2
    assert.equal(height(tower, 0), 84)
    // A few metres outside the arch reveal the two branches and the center gap.
    const station = tower + 7
    assert.ok(height(station, 0) < 40)
    for (const offset of [-4, 4]) assert.ok(height(station, offset) > 43)
    assert.ok(height(527 * side, 8) > 28)
    assert.ok(height(700 * side, 8) < 24)
    const landing = height(side < 0 ? -949 : 817, 8)
    assert.ok(landing > 1.5 && landing < 2)
  }
})

test('four cable planes rise from the center toward both saddles', () => {
  for (const side of [-1, 1]) {
    for (const b of [-13, -2.45, 2.45, 13]) {
      // Inner cables converge toward the center pier; outer ones diverge.
      const spread = Math.sign(b) * (Math.abs(b) > 3 ? 1 : -1)
      const low = height(0, b)
      const middle = height(side * 121, b + spread * 0.64)
      const high = height(side * 235, b + spread * 1.24)
      assert.ok(low > 48 && low < 50)
      assert.ok(middle > 56 && middle < 59)
      assert.ok(high > 79 && high < 82)
    }
  }
})
