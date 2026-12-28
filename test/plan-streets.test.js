import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { streets } from '../src/plan-streets.js'

test('street tiles share bundled sources and never contact the catalog in local mode', async (t) => {
  const labels = [],
    requests = []
  class Path {
    moveTo() {}
    lineTo() {}
    closePath() {}
  }
  const ctx = {
    scale() {},
    translate() {},
    save() {},
    restore() {},
    fillRect() {},
    fill() {},
    stroke() {},
    rotate(angle) {
      assert.ok(Math.abs(angle) <= Math.PI / 2)
    },
    strokeText() {},
    fillText(text) {
      labels.push(text)
    },
    measureText(text) {
      return { width: text.length * 6 }
    },
  }
  globalThis.window = { screen: {}, addEventListener() {}, removeEventListener() {} }
  globalThis.document = {
    baseURI: 'https://local.invalid/map/index.html',
    documentElement: { style: {} },
    createElement: () => ({ getContext: () => ctx }),
    addEventListener() {},
    removeEventListener() {},
  }
  globalThis.Path2D = Path
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.Path2D
  })
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url)
    const file = new URL(url).pathname.replace(/^\/map/, 'public')
    return new Response(await readFile(file))
  })
  const { default: L } = await import('leaflet')
  let errors = 0
  const layer = streets(L, true, () => errors++)
  assert.ok(layer instanceof L.GridLayer)
  const draw = (x, y, z) =>
    new Promise((resolve, reject) => {
      layer.createTile({ x, y, z }, (error, canvas) => (error ? reject(error) : resolve(canvas)))
    })
  const stale = layer.createTile({ x: 4824, y: 6157, z: 14 }, () => assert.fail('stale tile'))
  layer.fire('tileunload', { tile: stale })
  await Promise.all([
    draw(4824 * 32 + 13, 6157 * 32 + 13, 19),
    draw(4824 * 32 + 14, 6157 * 32 + 13, 19),
    draw(603 * 4, 769 * 4, 13),
  ])
  assert.ok(labels.some((name) => name.endsWith(' St')))
  assert.equal(errors, 0)
  await assert.rejects(draw(0, 0, 14), /local map coverage/)
  await assert.rejects(draw(1, 0, 14), /local map coverage/)
  assert.equal(errors, 1)
  assert.deepEqual(requests, [
    'https://local.invalid/map/harbor/14-4824-6157.gz',
    'https://local.invalid/map/harbor/11-603-769.gz',
  ])
})
