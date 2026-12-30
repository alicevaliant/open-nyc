import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE, unlisted } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3020373.json' with { type: 'json' }

test('126 Seventh Avenue: spire, intersecting nave and transept, lower rear range', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const stop = unlisted.find(s => s.walk === 'bin-3020373')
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
  probe(5.71, 11.5, 25.12)
  probe(9, 11.5, 21.51)
  probe(-3, 21.39, 25.12)
  probe(-3, 24, 22.21)
  probe(5, 43, 15.16)
  probe(-4.38, 1.92, 59.09)
  probe(-3.8, 1.92, 63.1)
  probe(20.4, 2.7, 7.12)
  // The two recessed portals have separate flights, not a continuous platform.
  probe(6.4, -1.19, 0.67)
  probe(6.4, -1.97, 0.17)
  probe(-8.31, 1.92, 0.67)
  assert.equal(at(-10.1, 1.92, -2), -2)
  assert.equal(at(5.71, -3, -2), -2)
})
