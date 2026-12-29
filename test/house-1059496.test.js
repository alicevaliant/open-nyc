import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1059496.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const select = studiesFor(spec.tile.join(','))
const matches = []
for (const f of features(tile.building)) {
  if (f.id !== spec.feature) continue
  for (const r of f.loadGeometry()) {
    const draw = select(f, [r], spec.bin)
    if (draw) matches.push({ f, r, draw })
  }
}

test('1161 Amsterdam: match only the full ground ring, feature and BIN', () => {
  assert.equal(matches.length, 1)
  const { f, r } = matches[0]
  assert.equal(select(f, [r], 1059497), undefined)
  const other = r.map(({ x, y }) => ({ x, y }))
  other[2].x++
  assert.equal(select(f, [other], spec.bin), undefined)
  assert.equal(select({ id: 36295540, extent: 4096 }, [r], spec.bin), undefined)
})

const batch = new Batch()
matches[0].draw(batch)
const { position, index, detail } = batch.pack()
const local = new Float32Array(position.length)
const span = Math.hypot(32, 58)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 8150 * TILE / 4096, z = position[i + 2] + 23080 * TILE / 4096
  local[i] = (-32 * x + 58 * z) / span
  local[i + 1] = position[i + 1] + 0.68
  local[i + 2] = (58 * x + 32 * z) / span
}
const at = indexSurface(local, index)

test('Casa Italiana: pitched shoulders, central raised hip, rear high patch and open pavement', () => {
  assert.ok(index.length <= 12000 * 3 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (const [x, d, h] of [[15, 3.2, 31.4], [15, 1.6, 30.34], [23, 6.4, 29.02], [26.9, 6, 27], [2, 10, 30.4]]) {
    assert.ok(Math.abs(at(x, d) - h) < 0.12, `${x} / ${d}: ${at(x, d)}`)
  }
  assert.equal(at(15, -5, -2), -2)
})

function glassHead(axis, bottom, upper) {
  let head = -Infinity, left = Infinity, right = -Infinity
  for (let i = 0; i < local.length; i += 3) {
    if (detail[i + 2] !== 9.375 || Math.abs(axis - local[i]) > 1.12) continue
    if (local[i + 1] < bottom || local[i + 1] > upper) continue
    if (local[i + 1] > head + 0.002) {
      head = local[i + 1]
      left = right = local[i]
    } else if (Math.abs(local[i + 1] - head) < 0.002) {
      left = Math.min(left, local[i])
      right = Math.max(right, local[i])
    }
  }
  return [(left + right) / 2, head]
}
const axes = [7.64, 11.26, 14.96, 18.61, 22.26]
const heads = [[8, 10], [15, 16], [19, 20]].map(([lo, hi]) => axes.map(x => glassHead(x, lo, hi)))

test('Amsterdam Avenue: two tiers of five arches, square heads above, five lights over the eaves', () => {
  for (const [tier, expected] of [9.55, 15.8, 19.64].entries()) {
    heads[tier].forEach(([x, y], i) => {
      assert.ok(Math.abs(x - axes[i]) < 0.015 && Math.abs(y - expected) < 0.015)
    })
  }
  for (const x of [11.44, 13.22, 15, 16.78, 18.56]) {
    const [u, y] = glassHead(x, 27.5, 28.6)
    assert.ok(Math.abs(x - u) < 0.015 && Math.abs(y - 28.155) < 0.015)
  }
})
