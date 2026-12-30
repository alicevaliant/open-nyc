import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import spec from '../../../surveys/1004990.json' with { type: 'json' }

test('East Third clock stage: both dials and paired lights below the retained upper parts', () => {
  const study = studiesFor('4824,6159')
  const rings = [[[3635,1756],[3625,1774],[3607,1764],[3617,1746],[3635,1756]].map(([x,y]) => ({x,y}))]
  const match = id => study({id, extent: 4096}, rings, spec.bin)
  for (const id of [3224339452, 3224339622, 3224339522, 3224339480]) assert.equal(match(id), undefined)
  const batch = new Batch()
  match(3224339582)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const unit = TILE / 4096, span = Math.sqrt(424), mid = span * unit / 2
  const local = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 3607 * unit, dz = position[i+2] + 2332 * unit
    local.push([(18*dx + 10*dz)/span, position[i+1] + 0.68, (18*dz - 10*dx)/span, detail[i+2]])
  }
  const has = (u,h,v,pane = false) => local.some(([x,y,z,k]) =>
    Math.hypot(x-u,y-h,z-v) < 0.002 && (!pane || k > 9.125))
  assert.ok(has(mid, 34, 0.12) && has(-0.12, 34, -mid))
  for (const d of [-0.71, 0.71]) {
    assert.ok(has(mid + d, 28.55, 0.065, true))
    assert.ok(has(-0.065, 28.55, -mid + d, true))
  }
  assert.ok(has(mid, 19.37, 0.068))
  assert.ok(has(0,42.62,0))
  assert.equal(Math.max(...local.map(p => p[1])), 48.68)
})
