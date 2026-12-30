import test from 'node:test'
import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { Batch } from '../src/batch.js'
import { rowFrame } from '../src/row-frame.js'
import { catalog } from '../scripts/study-references.js'
import { leads, modules, search, suggestions, toolkit } from '../scripts/toolkit.js'

const entries = catalog({ includeHelpers: true })
const byBin = new Map(entries.map(e => [e.bin, e]))
const book = await toolkit(entries, { meshes: true })

test('each kit export has one recipe and real users, not merely same-name helpers', async () => {
  const exports = await modules()
  assert.deepEqual(new Map(book.parts.map(p => [p.name, p.module])), exports)
  for (const part of book.parts) {
    const users = entries.filter(e => e.parts.includes(part.name))
    assert.equal(part.count, users.length)
    assert.ok(part.examples.length > 0)
    for (const { bin } of part.examples) assert.ok(users.includes(byBin.get(bin)), `${part.name} in ${bin}`)
  }
})

test('the snippets as shown recreate the illustrated triangles using only their own imports and f', async () => {
  const house = new URL('../src/houses/bronx/', import.meta.url)
  for (const { name, mesh, imports, code } of book.parts) {
    const resolved = imports.replace(/from '([^']+)'/g, (_, path) => `from '${new URL(path, house)}'`)
    const program = `${resolved}\nexport function draw(f) {\n${code}\n}`
    const { draw } = await import(`data:text/javascript,${encodeURIComponent(program)}`)
    const batch = new Batch()
    draw(rowFrame(batch, [0, 0], [10, 0]))
    const packed = batch.pack()
    for (const key of ['position', 'index', 'tint']) assert.deepEqual(mesh[key], [...packed[key]], name)
    assert.ok(mesh.position.every(Number.isFinite) && packed.detail.every(Number.isFinite), name)
    assert.ok(mesh.index.length && mesh.index.length % 3 === 0, name)
    for (let i = 0; i < mesh.index.length; i += 3) {
      const abc = mesh.index.slice(i, i + 3).map(k => new Vector3().fromArray(mesh.position, 3 * k))
      assert.ok(new Triangle(...abc).getArea() > 1e-9, name)
    }
  }
})

test('gap prompts connect distinct custom implementations with existing alternatives', () => {
  const parts = new Set(book.parts.map(p => p.name))
  const names = new Set(parts)
  for (const gap of book.gaps) {
    assert.ok(!names.has(gap.name))
    names.add(gap.name)
    assert.ok(gap.related.length && gap.related.every(p => parts.has(p)), gap.name)
    assert.ok(new Set(gap.examples.map(e => e.bin)).size >= 2, gap.name)
    assert.equal(gap.count, entries.filter(e => e.helpers.includes(gap.helper)).length)
    for (const { bin } of gap.examples) {
      assert.ok(byBin.get(bin).helpers.includes(gap.helper), `${gap.helper} in ${bin}`)
    }
  }
})

test('observations find both known parts and unmet needs; function names open directly', () => {
  const names = query => search(book, query).map(p => p.name)
  assert.deepEqual(names('SASHFRAME'), ['sashFrame'])
  assert.deepEqual(names('iron scrolls'), ['ironScroll'])
  assert.deepEqual(names('curved balconies'), ['curvedBalcony'])
  assert.ok(names('pointed arches').includes('lancetHalf'))
  assert.ok(names('pointed arches').includes('twoCenteredLancet'))
  assert.deepEqual(names('wrought iron scrolls'), ['ironScroll'])
  assert.deepEqual(names('angled window face'), ['cantedOriel'])
  assert.deepEqual(names('slatted decks'), ['bars'])
  assert.deepEqual(names('circular arcs'), ['twoCenteredLancet'])
  assert.deepEqual(names('unmapped feature'), [])
})

test('a miss can suggest the individual details without claiming the whole assembly', () => {
  const query = 'fire escape pickets'
  assert.deepEqual(search(book, query), [])
  const hints = suggestions(book, query)
  assert.ok(hints.some(h => h.word === 'pickets' && h.names.includes('bars')))
  assert.ok(hints.some(h => h.word === 'escape' && h.names.includes('fireEscape')))
  assert.deepEqual(suggestions(book, 'narrow ladder'), [{ word: 'ladder', names: ['fireEscape'] }])
  assert.deepEqual(suggestions(book, 'unmapped feature'), [])
})

test('unreviewed leads count distinct drawings, not uses, reviewed helpers or kit names', () => {
  const sample = ['one', 'two'].map(source => ({ source, helpers: ['quoin', book.gaps[0].helper, 'panel'] }))
  sample[0].helpers.push('quoin', 'oneOff', 'oneOff')
  const expected = [{ helper: 'quoin', count: 2, sources: ['one', 'two'] }]
  assert.deepEqual(leads(sample, ''), expected)
  assert.deepEqual(leads(sample, 'quoins'), expected)
  assert.deepEqual(leads(sample, 'missing'), [])
})
