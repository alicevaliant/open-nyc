import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { housePages, models } from '../scripts/house-pages.js'

test('each drawing loads on its source tile and shares a page with its BIN lookup', async (t) => {
  // Run the Vite-generated modules, not the eager #houses branch used by Node.
  const plugin = housePages()
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (plugin.resolveId(specifier)) return { url: specifier, shortCircuit: true }
      if (specifier.startsWith('/src/') || specifier.startsWith('/surveys/'))
        return next(new URL(`..${specifier}`, import.meta.url).href, context)
      return next(specifier, context)
    },
    load(url, context, next) {
      const id = plugin.resolveId(url)
      if (id) return { format: 'module', source: plugin.load(id), shortCircuit: true }
      return next(url, context)
    },
  })
  t.after(() => hooks.deregister())
  const { pageFor, houses } = await import('../src/houses.vite.js')
  assert.equal(houses.length, 0)
  assert.equal(pageFor('0,0'), undefined)
  assert.equal(pageFor(0), undefined)
  const remaining = models()
  const pages = new Set(Array.from(remaining.keys(), pageFor))
  assert.ok(pages.size > 1 && pages.size < remaining.size)
  for (const load of pages) {
    const { default: entries } = await load()
    for (const [bin, spec, draw] of entries) {
      assert.equal(spec.bin, bin)
      assert.equal(pageFor(bin), load)
      assert.equal(pageFor(spec.tile.join(',')), load)
      const model = remaining.get(bin)
      assert.ok(model, `Unknown or duplicate drawing ${bin}`)
      assert.equal(draw, (await import(`../src/${model}.js`)).draw)
      remaining.delete(bin)
    }
  }
  assert.equal(remaining.size, 0)
})
