import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1087537.json' with { type: 'json' }

const file = new URL('../public/harbor/14-4825-6158.gz', import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor('4825,6158')
const batch = new Batch()

test('3 Park: only the large core of the multipart feature is fitted', () => {
  let count = 0
  for (const f of features(tile.building)) {
    if (![2797075810, 2797076090, 2797075760, 2876750812, 2659326142].includes(f.id)) continue
    for (const ring of f.loadGeometry()) {
      const draw = match(f, [ring], spec.bin)
      if (!draw) continue
      assert.equal(f.id, 2797075810)
      assert.equal(ring.length, 23)
      assert.equal(match(f, [ring], 0), undefined)
      count++
      draw(batch)
    }
  }
  assert.equal(count, 1)
  const { index, position, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))

  // Reproject the west return to the photo template. x=185 at the inner seam;
  // measure the band between adjacent openings rather than the pane frames.
  const [a, b] = spec.ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle), v = Math.sin(angle)
  const heads = new Set(), edges = []
  let glass = 0, roof = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - b[0] * TILE / 4096, z = position[i + 2] - b[1] * TILE / 4096
    const along = x * u + z * v, depth = z * u - x * v
    const h = position[i + 1] + 0.68
    if (detail[i + 2] === 5 && Math.abs(h - 159.52) < 0.001) roof++
    if (detail[i + 2] !== 9.375) continue
    glass++
    if (Math.abs(depth + 0.215) > 0.001 || along < -2 || along > 0) continue
    heads.add(h + 0.08)
    edges.push(185 + 4.85 * (along + (along < -1 ? -0.08 : 0.08)))
  }
  assert.ok(roof >= 3)
  assert.equal(glass, 8 * 31 * 4)
  assert.ok(Math.abs(Math.min(...edges) - 176) < 0.2)
  assert.ok(Math.abs(Math.max(...edges) - 183) < 0.2)
  const levels = [...heads].sort((a, b) => b - a).filter((_, i) => i % 2 === 0)
  assert.equal(levels.length, 31)
  for (const [i, observed] of spec.sources[0].spandrelCentersPx.entries()) {
    const band = (levels[i] - 2.48 + levels[i + 1]) / 2
    const predicted = 142 + (154.5 - band) * 4.85
    assert.ok(Math.abs(predicted - observed) < 2, `band ${i}: ${predicted} vs ${observed}`)
  }
})
