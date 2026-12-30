import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy, studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/4005016.json' with { type: 'json' }

test('Queens Plaza North: five recessed arch heads, projecting central canopy, laser deck', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring, unit = TILE / 4096
  const span = Math.hypot(b[0]-a[0], b[1]-a[1]), center = span * unit / 2
  const u = (b[0]-a[0])/span, v = (b[1]-a[1])/span
  const local = position.slice()
  const heads = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0]*unit, z = position[i+2] - a[1]*unit
    local.set([u*x + v*z - center, position[i+1] + 0.68, u*z - v*x], i)
    if (detail[i+2] > 9.125 && Math.abs(local[i+1]-11.05) < 0.002) heads.push(local[i])
  }
  for (const bay of [-2, -1, 0, 1, 2]) assert.ok(heads.some(x => Math.abs(x-bay*7.79) < 0.002))
  const h = indexSurface(local, index)
  assert.ok(Math.abs(h(0, 1.65) - 3.43) < 0.002)
  assert.ok(Math.abs(h(0, -12) - 28.14) < 0.002)
  assert.equal(h(-7.79, 1.65), -Infinity)
})

test('Queens Plaza North: suppress only the exact eastern buffer in Illustrated', () => {
  const select = studiesFor('4827,6157')
  const feature = { id: 2805997260, extent: 4096, properties: { render_height: 28, render_min_height: 0 } }
  const ring = [[11, 3134], [-64, 3243], [-64, 3137], [-38, 3099], [11, 3134]].map(([x, y]) => ({ x, y }))
  const batch = new Batch()
  select(feature, [ring], spec.bin)(batch)
  assert.equal(batch.indices.length, 0)
  ring[1].y++
  assert.equal(select(feature, [ring], spec.bin), undefined)
})
