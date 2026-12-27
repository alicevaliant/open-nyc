import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/road-layout.js'
import { pavement } from '../src/pavement.js'
import { indexSurface } from '../src/surfaces.js'

const origin = { x: 0, z: 0 }

test('short street reuses the original 17 quads, including center stripes and curb returns', () => {
  const { paving, items } = layout([[1, 0, 7, 0, 4, 0]], origin)
  assert.equal(items.length, 0)
  const { position, index, detail } = paving
  assert.equal(position.length, 17 * 4 * 3)
  assert.equal(detail.length, position.length)
  assert.equal(index.length, 17 * 6)
  const triangles = {}
  for (let i = 0; i < index.length; i += 3) {
    const kind = detail[3 * index[i] + 2]
    assert.equal(detail[3 * index[i + 1] + 2], kind)
    assert.equal(detail[3 * index[i + 2] + 2], kind)
    triangles[kind] = (triangles[kind] ?? 0) + 1
  }
  // End caps, two walks, six stone faces, two gutters, one bed, two lines.
  assert.deepEqual(triangles, { 0: 8, '-2': 4, '-3': 12, '-4': 4, '-5': 2, '-6': 4 })
})

test('joints stay in street metres on both curbs across camera crops and a tile split', () => {
  const west = [-600, -800],
    split = [30, 40],
    east = [600, 800]
  for (const tiles of [
    [[...west, ...east, 7, 0]],
    [
      [...west, ...split, 7, 0],
      [...split, ...east, 7, 0],
    ],
  ]) {
    for (const eye of [origin, { x: 48, z: 64 }]) {
      const { position, detail } = layout(tiles, eye).paving
      const sides = new Set()
      for (let i = 0; i < detail.length; i += 3) {
        const kind = detail[i + 2]
        if (kind !== -2 && kind !== -3 && kind !== -4) continue
        const x = position[i],
          z = position[i + 2]
        const along = 0.6 * x + 0.8 * z,
          across = 0.6 * z - 0.8 * x
        const side = Math.sign(across)
        sides.add(side)
        const edge = side * (kind === -2 ? 7.23 : 7)
        assert.ok(Math.abs(detail[i] - along) < 0.0001)
        assert.ok(Math.abs(detail[i + 1] - (across - edge)) < 0.0001)
      }
      assert.equal(sides.size, 2)
    }
  }
})

test('skip lines retain their 10 ft / 30 ft cadence through a split stripe and camera crops', () => {
  for (const tiles of [
    [[-500, 0, 500, 0, 7, 1]],
    [
      [-500, 0, 13, 0, 7, 1],
      [13, 0, 500, 0, 7, 1],
    ],
  ]) {
    for (const eye of [origin, { x: 200, z: 0 }]) {
      const { position, index, detail } = layout(tiles, eye).paving
      const height = indexSurface(position, index)
      for (const t of [-1.55, 1.55]) {
        for (const x of [12.2, 12.9, 13.1, 15.2, 24.4]) assert.ok(height(x, t) > -0.84)
        for (const x of [12.1, 15.3, 20, 24.3]) assert.ok(height(x, t) < -0.84)
      }
      for (let i = 0; i < detail.length; i += 3) {
        if (detail[i + 2] !== -6) continue
        assert.equal(detail[i], 3)
        assert.ok(Math.abs(detail[i + 1] - (1.5 + position[i + 2] / 3.1)) < 1e-5)
      }
    }
  }
})

test('walking detail stays procedural and uses only pre-branch derivatives', () => {
  const code = pavement.replace(/\/\/.*/g, '')
  assert.doesNotMatch(code, /\b(?:sampler\w*|texture\w*|dFdx|dFdy|fwidth|for|while)\b/)
  assert.ok((code.match(/\bnoise\s*\(/g) ?? []).length <= 2)
})
