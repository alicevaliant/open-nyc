import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { houseBin } from '../src/house-path.js'
import { catalog, references } from '../scripts/study-references.js'

const entries = catalog()

test('a numeric drawing must be filed in the borough its BIN identifies', () => {
  assert.equal(houseBin('./houses/bronx/2012219.js'), 2012219)
  assert.throws(() => houseBin('./houses/queens/2012219.js'), /Misfiled/)
})

test('worked examples point to a survey, drawing and test, including the early named studies', () => {
  assert.ok(entries.some(e => e.source === 'src/joralemon.js'))
  assert.equal(new Set(entries.map(e => e.bin)).size, entries.length)
  for (const { survey, source, test, size } of entries) {
    assert.ok(size > 0, survey)
    for (const path of [survey, source, test]) assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path)
  }
})

test('a part query requires an actual kit import, not a similarly named local function', () => {
  const sample = entries.filter(e => [1084075, 3395389, 1001871].includes(e.bin))
  const results = references(sample, { part: 'curtainGrid', observed: 'brick' })
  assert.deepEqual(results.map(e => e.bin), [1084075, 3395389])
  assert.ok(results.every(e => e.parts.includes('curtainGrid')))
  assert.deepEqual(references(entries, { part: 'notAComponent', observed: 'brick' }), [])
})

test('a tower with a curtain wall ranks above a glazed bell tower', () => {
  const sample = entries.filter(e => [1000874, 5000187].includes(e.bin))
  const results = references(sample, { observed: 'glass curtain-wall tower' })
  assert.deepEqual(results.map(e => e.bin), [1000874, 5000187])
  assert.ok(results[0].matched.includes('curtain'))
  assert.ok(results[0].matched.includes('tower'))
})

test('equally strong matches, including part-only searches, sort by numeric BIN', () => {
  const examples = [104, 21, 95, 38].map(bin => ({
    bin, parts: ['archHead'], terms: new Set(['arch']),
  }))
  for (const query of [{ part: 'archHead' }, { observed: 'arches' }]) {
    assert.deepEqual(references(examples, query).map(e => e.bin), [21, 38, 95])
  }
})

test('the target is excluded and footprint scale breaks ties without creating evidence', () => {
  const examples = [10, 19, 20, 2, 9].map((size, bin) => ({
    size, bin, parts: [], terms: new Set(['armory', 'arch']),
  }))
  const ring = [[12, 0], [17, 0], [17, 4], [12, 4]]
  const query = { bin: '2', observed: 'armoury with arched openings', ring }
  const matches = references(examples, query)
  assert.deepEqual(matches.map(e => e.bin), [1, 0, 4])
  assert.deepEqual(matches[0].matched, ['armory', 'arch'])
  assert.deepEqual(references(examples, { ...query, ring: [...ring, ring[0]] }), matches)
  assert.deepEqual(references(examples, { observed: 'unknown', ring }), [])
})
