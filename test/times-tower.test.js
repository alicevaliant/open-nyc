import assert from 'node:assert/strict'
import test from 'node:test'
import { TILE } from '../src/geo.js'
import { times } from '../src/times.js'

const unit = TILE / 4096
const at = (x, z) => [x * unit, (z - 12288) * unit]
const corners = [at(3227, 1886), at(3204, 1922), at(3241, 1943), at(3252, 1898)]
const { position, detail } = times()

// Signed distance outwards from one of the three walls under the wrap.
function offset([x, z], [a, b], [c, d]) {
  return ((z - b) * (c - a) - (x - a) * (d - b)) / Math.hypot(c - a, d - b)
}

test('One Times Square: the luminous underside bevel and rail meet around both southern corners', () => {
  const [cx, cz] = at(3230, 1912)
  for (const [height, depth] of [
    [71.28, 1.18],
    [71.48, 1.52],
    [73.21, 1.48],
  ]) {
    const points = []
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== 9 || Math.abs(position[i + 1] - height) > 0.001) continue
      const x = position[i], z = position[i + 2]
      if (Math.hypot(x - cx, z - cz) < 23) points.push([x, z])
    }
    assert.equal(points.length, 6)
    for (const i of [1, 2]) {
      const seam = points.filter(
        (p) =>
          Math.abs(offset(p, corners[i - 1], corners[i]) - depth) < 0.001 &&
          Math.abs(offset(p, corners[i], corners[i + 1]) - depth) < 0.001,
      )
      assert.equal(seam.length, 2, `both edges at ${height} m, corner ${i}`)
      assert.equal(seam[0][0], seam[1][0])
      assert.equal(seam[0][1], seam[1][1])
    }
  }
})
