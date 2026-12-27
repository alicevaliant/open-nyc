import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { lotUses } from '../src/uses.js'
import { wallPlan, wallStyle } from '../src/facades.js'
import { buildingRecord, loadRecords } from '../src/records.js'
import { buildLayers, decode } from '../src/tiles.js'

test('use cues replace width guesses, never party walls or unexposed sides', () => {
  for (const [use, style] of Object.entries({
    house: 'row',
    apartment: 'lobby',
    mixed: 'shop',
    retail: 'shop',
    office: 'lobby',
    other: 'side',
  })) {
    const role = (width, length) =>
      wallStyle(wallPlan(length, 10, 1, width, 3, 1920, 'shop', use).code).style
    assert.equal(role(18, 8), style)
    assert.equal(role(0, 8), 'side')
    assert.equal(role(15, 1), 'blank')
  }
})

test('1186 shares a retail shell; 1190 and 1181 have mixed uses and ground-floor shops', async (t) => {
  const base = 'https://local.test/'
  const read = (path) => readFileSync(new URL('../public/' + path, import.meta.url))
  const get = t.mock.method(
    globalThis,
    'fetch',
    async (url) => new Response(read(new URL(url).pathname.slice(1))),
  )
  const [uses, match] = await Promise.all([lotUses(base), loadRecords(base, 4827, 6161)])
  const layers = decode(gunzipSync(read('harbor/14-4827-6161.gz')))
  const batches = buildLayers(layers, 4827, 6161, match, undefined, uses)
  for (const [id, code] of [
    [3043688, 'retail'],
    [3043689, 'mixed'],
    [3074309, 'mixed'],
  ]) {
    const r = await buildingRecord(base, id)
    assert.equal(uses.get(r.bbl), code)
    let shop = false
    for (const { buildings, detail, index } of batches)
      for (let i = 0; i < buildings.length; i += 5) {
        if (buildings[i + 4] !== id) continue
        for (let k = buildings[i + 2]; k < buildings[i + 3]; k += 3)
          if (wallStyle(detail[index[k] * 3 + 2]).style === 'shop') shop = true
      }
    assert.ok(shop, `missing shop ${id}`)
  }
  assert.equal(await lotUses(base), uses)
  assert.equal(get.mock.callCount(), 2)
})
