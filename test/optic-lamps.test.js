import test from 'node:test'
import assert from 'node:assert/strict'
import { lightField } from '../src/light-field.js'

test('garden pool rounds each channel like Math.round, including exact half values', () => {
  const field = lightField()
  field.addGarden({ position: [-1000, 13.8, 0], detail: [0, 0, 9] })
  field.update({ x: -1000, y: 1, z: 0 }, [], true)
  const { data, width } = field.uniforms.streetMap.value.image
  for (let j = -9; j < 9; j++) {
    for (let i = -9; i < 9; i++) {
      const t = 1 - ((i + 0.5) ** 2 + (j + 0.5) ** 2) / 81
      if (t <= 0) continue
      // At (4.5, 4.5) t = 0.5 and green is exactly 13.5.
      const offset = ((j + 128) * width + i + 128) * 4
      for (const [channel, value] of [152, 108, 55].entries()) {
        assert.equal(data[offset + channel], Math.round(t * t * t * value))
      }
      assert.equal(data[offset + 3], 50)
    }
  }
})

test('a sign masks a bay strictly inside its radius, before offsetting the pool', () => {
  const field = lightField()
  const p = { x: -1000, y: 1, z: 0 }
  const wall = { x: -1001.5, z: 1.8, dx: 1, dz: 0, length: 4, style: 'shop' }
  function red(signs, panes) {
    field.update(p, [], true, undefined, signs, panes)
    const { data, width } = field.uniforms.streetMap.value.image
    return data[(128 * width + 128) * 4]
  }
  for (const dz of [3.99, 4, 4.01]) {
    const signs = [[-999.5 + 3, wall.z + dz, 0, 8, '', 'shop']]
    assert.equal(red(signs, [wall]) - red(signs, []), dz < 4 ? 0 : 74)
  }
})
