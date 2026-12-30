import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE, unlisted } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import { draw } from '../../../src/houses/manhattan/1056607.js'
import site from '../../../surveys/1056607.json' with { type: 'json' }

test('924 West End Avenue: the packed roof preserves both W 105th courts and the raised core', () => {
  const batch = new Batch()
  draw(batch, site)
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  const view = unlisted.find(p => p.walk === 'bin-1056607')
  assert.equal(indexSurface(position, index)(view.x, view.z, -2), -2)
  const [[x, z]] = site.ring, len = Math.hypot(28, 53)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    position.set([(-28 * a + 53 * b) / len, position[i + 1] + 0.68, (-53 * a - 28 * b) / len], i)
  }
  // Each row of West End lights lies behind the outer wall. The central
  // two groups have broad split sashes; the second group has one entry below.
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    if (detail[i + 2] > 9.125 && position[i + 2] < -0.1 && position[i + 2] > -0.41)
      glass.push([position[i], position[i + 1], position[i + 2]])
  }
  assert.equal(glass.length, 4 * (8 * 12 + 7))
  assert.equal(glass.filter(([, , z]) => z < -0.35).length, 4)
  for (const [x, y] of site.fit.projectedChecksXYuv) {
    const near = glass.filter(([a, b]) => Math.abs(a - x) < 1 && Math.abs(b - y) < 1.1)
    assert.equal(near.length, 4)
    assert.ok(Math.abs(near.reduce((s, [a]) => s + a, 0) / 4 - x) < 0.005)
    assert.ok(Math.abs(near.reduce((s, [, b]) => s + b, 0) / 4 - y) < 0.005)
  }
  const at = indexSurface(position, index)
  for (const x of [4, 16, 25]) assert.ok(Math.abs(at(x, -6) - 43.02) < 0.01)
  assert.ok(Math.abs(at(16, -26) - 53.66) < 0.01)
  for (const z of [-18, -38]) assert.equal(at(23, z, -2), -2)
})
