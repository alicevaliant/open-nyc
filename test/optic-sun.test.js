import test from 'node:test'
import assert from 'node:assert/strict'
import { Float32BufferAttribute, Uint16BufferAttribute } from 'three'
import { sunField, size, step } from '../src/sun.js'

test('a sloping roof enters and leaves scanlines at the same texels in either winding', () => {
  const field = sunField()
  const { sunMap, sunRay } = field.uniforms
  const eye = { x: 0, y: 4, z: 0 }
  // Multiples of 25 at the vertices keep both projections exact in Float32.
  const height = (x, z) => 25 + (25 * (x + z)) / 8
  for (const sunset of [false, true]) {
    // Place the projected vertices on texel centres, with a known height plane.
    field.update(eye, [], true, sunset)
    const { x: dx, y: dz } = sunRay.value
    function vertex(x, z) {
      const y = height(x, z)
      return [(x + 0.5) * step - dx * y, y, (z + 0.5) * step - dz * y]
    }
    const position = new Float32BufferAttribute([...vertex(0, 0), ...vertex(16, 8), ...vertex(8, 16)], 3)
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 2, 0], [2, 0, 1]]) {
      const index = new Uint16BufferAttribute(order, 1)
      const geometry = { attributes: { position }, index, userData: {} }
      field.update(eye, [{ geometry, userData: {} }], true, sunset)
      const data = sunMap.value.image.data
      for (let z = 0; z <= 16; z++) {
        for (let x = 0; x <= 16; x++) {
          const inside = x >= z / 2 && x <= 2 * z && x <= 24 - z
          const i = 4 * ((size / 2 + z) * size + size / 2 + x)
          assert.equal(data[i] * 256 + data[i + 1], inside ? (32 + height(x, z)) * 64 : 0)
          assert.equal(data[i + 2], inside ? 255 : 0)
        }
      }
    }
  }
  sunMap.value.dispose()
})
