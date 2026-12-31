import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1083136.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1083136.json' with { type: 'json' }

test('66 West 12th: exact part carries two recessed portals, projecting stripes and stepped roof', () => {
  const tile = loadHouseTile('4824-6158')
  const part = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor('4824,6158')
  const rings = part.loadGeometry().filter(r => match(part, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(part, rings, 0), undefined)
  assert.equal(match(part, [rings[0].slice(1)], spec.bin), undefined)
  const batch = new Batch()
  match(part, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const stripes = new Set(), roof = new Set(), entries = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 1307 * TILE / 4096, z = position[i + 2] + 5312 * TILE / 4096
    const out = (19 * x - 34 * z) / Math.hypot(34, 19)
    const y = Math.round((position[i + 1] + .68) * 100)
    if (Math.abs(out - .222) < .001) stripes.add(y)
    if (detail[i + 2] === 5) roof.add(y)
    if (y < 283 && detail[i + 2] > 9.125) {
      assert.ok(Math.abs(out + .79) < .001)
      entries.push((-34 * x - 19 * z) / Math.hypot(34, 19))
    }
  }
  assert.equal(stripes.size, 52)
  assert.deepEqual([...roof], [2868, 3226, 2844, 2534, 1870, 535])
  assert.equal(entries.filter(x => x < 5).length, 8)
  assert.equal(entries.filter(x => x > 6).length, 20)
})

test('band turns onto the east return; lined portals carry seven thirteen-rail leaves', () => {
  const batch = new Batch()
  draw(batch, spec)
  const { position, index } = batch.pack()
  // Coordinates in millimetres along, above and out of the stone frontage.
  const local = Array.from({ length: position.length / 3 }, (_, i) => {
    const x = position[3 * i] - 1307 * TILE / 4096, z = position[3 * i + 2] + 5312 * TILE / 4096
    const scale = 1000 / Math.hypot(34, 19)
    return [Math.round((-34 * x - 19 * z) * scale), Math.round(1000 * (position[3 * i + 1] + .68)),
      Math.round((19 * x - 34 * z) * scale)]
  })
  let folds = 0, rails = 0
  const jambs = new Map([2340, 4190, 6560, 11430].map(x => [x, 0]))
  for (let i = 0; i < index.length; i += 3) {
    const tri = [local[index[i]], local[index[i + 1]], local[index[i + 2]]]
    const [[x, y, z], [, h, d], [, k, e]] = tri
    if (tri.every(([a]) => a <= 0) && tri.some(([, , b]) => b === 222) &&
        tri.some(([, , b]) => b < -1000) && (h !== y || k !== y)) folds++
    if (tri.every(([, , b]) => b === -728)) rails++
    if (jambs.has(x) && tri.every(([a, , b]) => a === x && b >= -630 && b <= 0)) {
      jambs.set(x, jambs.get(x) + Math.abs((h - y) * (e - z) - (k - y) * (d - z)) / 2)
    }
  }
  assert.equal(folds, 26 * 2)
  assert.equal(rails, 7 * 13 * 2)
  for (const area of jambs.values()) assert.equal(area, (2830 - 35) * 630)
})
