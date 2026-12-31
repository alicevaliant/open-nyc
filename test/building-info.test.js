import assert from 'node:assert/strict'
import test from 'node:test'
import { buildingSelection, streetInspection } from '../src/ui/building-info.js'

function panels(t) {
  const nodes = new Map()
  const createElement = (tag) => ({
    tag,
    children: [],
    append(node) {
      this.children.push(node)
    },
    set textContent(text) {
      this.children = []
      this.text = text
    },
    get textContent() {
      return this.text || ''
    },
  })
  const querySelector = (name) => {
    if (!nodes.has(name))
      nodes.set(name, Object.assign(createElement('div'), { hidden: true, querySelector }))
    return nodes.get(name)
  }
  globalThis.document = { baseURI: 'https://local.invalid/', querySelector, createElement }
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

test('the last inspected building owns both the visible highlight and the asynchronous notes', async (t) => {
  const $ = panels(t)
  const marks = [],
    pending = Promise.withResolvers()
  const inspection = streetInspection(() => true, {
    inspect: (hit) => marks.push(hit?.bin),
    studyFor: (bin) =>
      bin === 1000001
        ? pending.promise
        : {
            bin,
            address: 'New address',
            sources: [
              {
                url: 'https://example.org/source',
                credit: 'Author',
                date: '2000',
                observed: '<b>Wall</b>',
              },
            ],
            limits: ['Rear not visible'],
          },
  })
  const first = inspection.show({ bin: 1000001, x: 1, z: 2 })
  await inspection.show({ bin: 1000002, x: 3, z: 4 })
  pending.resolve({ bin: 1000001 })
  await first
  assert.equal(inspection.target.bin, 1000002)
  assert.equal($('h2').textContent, 'New address')
  const children = $('.record').children[0].children
  assert.equal(children.find((el) => el.tag === 'a').href, 'https://example.org/source')
  assert.ok(children.some((el) => el.textContent === '<b>Wall</b>'))
  assert.equal(children.at(-1).textContent, 'Rear not visible')
  inspection.close()
  assert.equal(inspection.target, null)
  assert.deepEqual(marks, [1000001, 1000002, undefined])
})
