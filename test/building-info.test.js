import assert from 'node:assert/strict'
import test from 'node:test'
import { buildingSelection, streetInspection } from '../src/ui/building-info.js'

function panels(t) {
  const nodes = new Map()
  const querySelector = (name) => {
    if (!nodes.has(name)) nodes.set(name, { hidden: true, querySelector })
    return nodes.get(name)
  }
  globalThis.document = { baseURI: 'https://local.invalid/', querySelector }
  t.after(() => delete globalThis.document)
  t.mock.method(globalThis, 'fetch', async (url) => {
    const rows = url.pathname === '/records/uses.gz' ? [[42, 'house']] : []
    return new Response(JSON.stringify(rows))
  })
  return querySelector
}

test('changing address while local records load only centers the latest selection', async (t) => {
  const $ = panels(t)
  const events = []
  const view = {
    ground: () => 10,
    select: (r) => events.push(r?.address ?? 'clear'),
    setTrees: (trees) => events.push(trees),
    highlight: (on) => events.push(on),
  }
  const selection = buildingSelection(view, true, () => events.push('center'))
  const place = { x: 0, z: 0, lon: -74, lat: 40.72, highlight: true }
  const first = new AbortController()
  const old = selection.select({ ...place, address: 'First' }, first.signal)
  assert.ok(selection.pending)
  assert.ok($('#highlight').disabled)
  first.abort()
  selection.clear()
  assert.ok(!selection.pending)
  assert.ok($('#info').hidden)
  const current = { ...place, address: 'Second', bbl: 42, floors: 1, ring: [] }
  await Promise.all([old, selection.select(current, new AbortController().signal)])
  assert.deepEqual(events, ['clear', null, 'Second', 'center'])
  assert.ok(!selection.pending)
  assert.equal(selection.target.base, 10)
  assert.deepEqual(selection.target.polys, [[current.ring]])
  assert.equal($('#address').textContent, 'Second')
  assert.equal($('#facts').textContent, 'Lot: Residential · house · 1 floor')
  assert.ok(!$('#highlight').disabled)
  $('#highlight').onchange({ target: { checked: false } })
  assert.equal(selection.target.highlight, false)
  assert.equal(events.at(-1), false)
})

test('a street lookup cannot replace a newer direct hit or reopen a dismissed card', async (t) => {
  const $ = panels(t)
  const inspection = streetInspection(() => true)
  const hit = { bin: 3043688, x: 0, z: 0 }
  const old = inspection.show(hit)
  await inspection.show({ record: { address: 'Latest', floors: 2, source: 'Local' } })
  await old
  assert.ok(inspection.open)
  assert.equal($('h2').textContent, 'Latest')
  assert.equal($('.summary').textContent, '2 floors')
  assert.equal($('.architecture').textContent, 'Local')
  const pending = inspection.show(hit)
  $('#close-building').onclick()
  await pending
  assert.ok(!inspection.open)
  await inspection.show(hit)
  assert.equal($('h2').textContent, '1182–1188 Broadway')
})
