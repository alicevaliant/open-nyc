import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1064361.json' with { type: 'json' }

function elevation() {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length <= 36000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [[a, b], [c, d]] = spec.ring
  const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
  const local = position.slice(), lights = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    const p = [u * x + v * z, position[i + 1] + 0.68, u * z - v * x]
    local.set(p, i)
    if (detail[i + 2] > 9.125) lights.push(p)
  }
  return { local, index, lights }
}

test('551 Fort Washington: stepped south screen, low wing, elevated deck and three door lights', () => {
  const { local, index, lights } = elevation()
  const at = indexSurface(local, index)
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.03, `${actual} vs ${expected}`)
  close(at(23, -3), 4.95)
  close(at(14, -3), 11.37)
  close(at(24, -14), 11.39)
  close(at(11, -8), 15.7)
  close(at(13, -26), 12.37)
  close(at(23, -26), 7.18)
  for (const x of [9.58, 11.91, 14.23, 16.56]) close(at(x, 0.4), 12.65)
  for (const x of [10.745, 13.07, 15.395]) {
    assert.equal(lights.filter(([l, y, z]) => Math.abs(l - x) < 0.7 && y < 3 && z > 0.2).length, 8)
  }
  assert.ok(lights.some(([x, y]) => Math.abs(x - 23.76) < 0.01 && Math.abs(y - 4.18) < 0.01))
})

test('551 Fort Washington: rounded blind recesses over the screens, wing lights and high deck', () => {
  const { local, index } = elevation()
  // Look straight through the elevation: local z now measures the nearest face.
  for (let i = 0; i < local.length; i += 3) {
    const y = local[i + 1]
    local[i + 1] = local[i + 2]
    local[i + 2] = y
  }
  const depth = indexSurface(local, index)
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.02, `${actual} vs ${expected}`)
  function recessedHead(x, spring, r, wall) {
    close(depth(x, spring + r - 0.07), wall + 0.025)
    close(depth(x, spring + r + 0.05), wall + 0.125)
    const offset = (r + 0.05) / Math.SQRT2
    for (const s of [-1, 1]) close(depth(x + s * offset, spring + offset), wall + 0.125)
  }
  for (const x of [10.745, 13.07, 15.395]) recessedHead(x, 11.25, 0.43, 0.19)
  for (const x of [10.49, 12.86, 15.15]) recessedHead(x, 16.24, 0.37, -5.92)
  recessedHead(21.02, 15.26, 0.31, -5.92)
  recessedHead(23.24, 5.53, 0.31, 0.202)
  recessedHead(23.55, 11.29, 0.35, -6.62)
})
