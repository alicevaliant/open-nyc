import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE, unlisted } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1015316.json' with { type: 'json' }

test('36 West 16th: transverse ridge, sloping aisles and low porch', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const stop = unlisted.find(s => s.walk === 'bin-1015316')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  const [[a, b], [c, d]] = spec.ring
  const len = Math.hypot(c - a, d - b), u = (c - a) / len, v = (d - b) / len
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a * TILE / 4096, z = position[i + 2] - b * TILE / 4096
    local.set([u * x + v * z, position[i + 1] + 0.68, v * x - u * z], i)
  }
  const at = indexSurface(local, index)
  const probe = (x, depth, target) =>
    assert.ok(Math.abs(at(x, depth) - target) < 0.09, `${x},${depth}: ${at(x, depth)} vs ${target}`)
  probe(7.95, 18, 31.03)
  probe(4, 18, 28.24)
  probe(-2, 23, 17.54)
  probe(-7, 42.19, 31.03)
  probe(-7, 46.19, 28.19)
  probe(7.95, 56, 29.5)
  probe(7.5, 2.6, 9.86)
  probe(7.95, 4.8, 35.5)
  probe(7.5, -1.02, 1)
  assert.equal(at(7.5, -2.6, -2), -2)
})
