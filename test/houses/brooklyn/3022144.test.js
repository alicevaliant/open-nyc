import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3022144.json' with { type: 'json' }

test('Park Slope Library: raised inscription, portico, shallow gable, sloped rear arm and entry steps', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    position.set([(dx*x + dz*z) / w, position[i + 1] + 0.68, (dz*x - dx*z) / w], i)
  }
  // The four column shafts are separate. Check the forward radius at
  // the change in stone tone, and the two sides of the cropped aperture.
  const includes = (x, y, d) => {
    for (let i = 0; i < position.length; i += 3) {
      if (Math.hypot(position[i] - x, position[i + 1] - y, position[i + 2] - d) < 0.025) return true
    }
    return false
  }
  for (const x of [0.45, 1.51, 5.4, 6.46]) assert.ok(includes(x, 3.64, -0.165))
  assert.ok(!includes(3.45, 3.64, -0.165))
  // Broad two-step modillions under the lip, including both corners.
  for (let i = 0; i < 8; i++) {
    const axis = i * w * TILE / (7 * 4096)
    assert.ok(includes(axis - 0.18, 8.72, -0.41))
    assert.ok(includes(axis + 0.21, 8.8, -0.49))
  }
  for (const x of [-4.06, -1.86]) assert.ok(includes(x, 6.18, 5.45))
  const at = indexSurface(position, index)
  const close = (x, d, h) => assert.ok(Math.abs(at(x, d, -2) - h) < 0.05, `${x},${d}: expected ${h}`)
  close(3.45, 0.21, 10.37)
  close(3.45, 3.3, 10.19)
  close(-11, 9.4, 11.34)
  close(16, 6.1, 10.16)
  close(3.71, 16, 10.65)
  close(3.71, 23, 9.9)
  close(3.45, -1.3, 0.831)
  close(3.45, -2.5, 0.166)
  close(3.45, -2.96, -2)
})

test('Park Slope Library: inner left wing sash, shouldered key and stone tablet', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index } = m.pack()
  // Turn the elevation face up, with the cropped bay centred at zero.
  const [a, b] = spec.ring.slice(16, 18)
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - b[0] * TILE / 4096, z = position[i + 2] - b[1] * TILE / 4096
    position.set([(dx*x + dz*z) / span + 2.28, (dx*z - dz*x) / span, position[i + 1] + 0.68], i)
  }
  const front = indexSurface(position, index)
  const check = (u, h, depth) => assert.ok(Math.abs(front(u, h) - depth) < 0.01,
    `front at ${u}, ${h}: expected ${depth}, got ${front(u, h)}`)
  for (const u of [-1/3, 0, 1/3]) {
    for (const h of [4.3, 4.92]) check(u, h, -0.26)
    check(u, 4.62, -0.21)
  }
  for (const u of [-0.15, 0.15]) {
    for (const h of [4.3, 4.92, 5.7]) check(u, h, -0.198)
    check(u, 3.5, -0.22) // no vertical bars below the meeting rail
  }
  check(0.31, 6.3, 0.018)
  check(0.31, 6.8, 0.08)
  check(0, 7.6, 0.105)
  check(0.84, 7.6, 0.15)
  check(0.98, 7.6, 0)
})
