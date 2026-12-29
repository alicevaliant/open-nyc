import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1016926.json' with { type: 'json' }

test('29th Street west court: three tall lancets beneath paired lights and a measured steeple', () => {
  const file = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const f = [...features(tile.building)].find((item) => item.id === spec.feature)
  const select = studiesFor('4824,6158')
  const rings = f.loadGeometry().filter((r) => select(f, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(select(f, rings, spec.bin + 1), undefined)
  const mesh = new Batch()
  select(f, rings, spec.bin)(mesh)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  const [ax, az] = spec.ring[23], [bx, bz] = spec.ring[22]
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  const panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - ax * TILE / 4096, dz = position[i + 2] - az * TILE / 4096
    const x = u * dx + v * dz, z = u * dz - v * dx, h = position[i + 1] + 0.68
    position.set([x, h, z], i)
    if (detail[i + 2] > 9.125) panes.push([x, h, z])
  }
  const top = indexSurface(position, index)
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.05, `${actual} vs ${expected}`)
  near(top(12.1, 11.42), 18.86)
  near(top(18, 6.15), 8.54)
  near(top(6, 4.6), 8.37)
  near(top(36.34, 23), 6.67)
  near(top(12.1, 14.93), 3.78)
  assert.equal(top(12, 18, -2), -2)
  for (const [center, apex] of [[11.3, 7.87], [12.23, 8.23], [13.16, 7.87], [11.71, 12], [12.49, 12]]) {
    assert.ok(panes.some(([x, y, z]) => Math.abs(x - center) < 0.01 && Math.abs(y - apex) < 0.01 && z > 13.3))
  }
})
