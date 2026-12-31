import assert from 'node:assert/strict'
import { register } from 'node:module'
import test from 'node:test'
import { PerspectiveCamera, Scene, TextureLoader } from 'three'
import { TILE } from '../src/geo.js'

// Exercise the browser's lazy path without Vite or the eager Node archive.
register(new URL(`data:text/javascript,${encodeURIComponent(`
  export function load(url, context, next) {
    if (url.endsWith('/src/houses.node.js')) return {
      format: 'module', shortCircuit: true,
      source: 'export const houses = [], pages = new Map(), pageFor = key => pages.get(key)',
    }
    if (url.endsWith('/src/worker.js?worker')) return {
      format: 'module', shortCircuit: true,
      source: 'export default class { constructor() { return globalThis.tileWorker } }',
    }
    return next(url, context)
  }
`)}`))
const { pages } = await import('#houses')
const { prepareStudies, studiesFor, studyNotes } = await import('../src/study.js')
const { stream } = await import('../src/world.js')

function viewer(t) {
  t.mock.method(console, 'warn', () => {})
  t.mock.method(TextureLoader.prototype, 'load', () => null)
  const sent = []
  globalThis.document = { baseURI: 'https://example.org/' }
  globalThis.tileWorker = { postMessage: (data) => sent.push(data), terminate() {} }
  t.after(() => {
    delete globalThis.document
    delete globalThis.tileWorker
  })
  const map = stream(new Scene(), {}, () => {}, true)
  const p = { x: 7.5 * TILE, z: -0.5 * TILE, y: 100, yaw: 0, pitch: 0 }
  const camera = new PerspectiveCamera()
  return { map, sent, p, update: () => map.updateView(p, 0.5, 1, null, camera) }
}

test('a missing worker releases both slots without sending more requests', async (t) => {
  const { map, sent, update } = viewer(t)
  assert.ok(update().pending)
  assert.equal(sent.length, 2)
  tileWorker.onerror(Error('404'))
  const status = update()
  assert.ok(status.failed && status.workerFailed && !status.pending)
  assert.equal(await map.studyFor(1064361), null)
  assert.equal(sent.length, 2)
})

test('a rejected study helper still installs ordinary geometry and retains buffer masks', async (t) => {
  const { map, sent, p, update } = viewer(t)
  update()
  const [tile] = sent
  assert.equal(tile.key, '4831,6159')
  pages.set(tile.key, () => Promise.reject(Error('missing helper')))
  // An empty vector tile should still produce the ground plane.
  t.mock.method(globalThis, 'fetch', async (url) =>
    new Response(String(url).includes('/harbor/') ? new Uint8Array() : '[]'),
  )
  globalThis.self = { postMessage: (data) => tileWorker.onmessage({ data }) }
  t.after(() => {
    delete globalThis.self
  })
  await import('../src/worker.js')
  await self.onmessage({ data: tile })
  const status = update()
  assert.ok(status.studiesMissing && !status.failed)
  assert.ok(map.tileAt(p.x, p.z)[0].geometry.index.count >= 6)
  map.setIllustrated(false)
  assert.equal(update().studiesMissing, false)
  const feature = { id: 2505372770, extent: 4096, properties: { render_height: 14 } }
  const ring = [[3110, 4160], [3112, 4159], [3112, 4160], [3110, 4160]]
  const rings = [ring.map(([x, y]) => ({ x, y }))]
  assert.equal(typeof studiesFor(tile.key)(feature, rings, 4079979), 'function')
})

test('a malformed page does not admit partial study notes', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const bin = 1000001
  const entry = [bin, { bin, tile: [4823, 6160], sources: [] }, () => {}]
  pages.set(bin, async () => ({ default: [entry, entry] }))
  assert.equal(await prepareStudies(bin), false)
  assert.equal(studyNotes(bin), null)
})

test('a hung page has a shared deadline for tiles and notes and is not retried', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const warn = t.mock.method(console, 'warn', () => {})
  const load = t.mock.fn(() => new Promise(() => {}))
  pages.set('4825,6157', load)
  pages.set(1017084, load)
  const pending = prepareStudies('4825,6157')
  assert.equal(prepareStudies(1017084), pending)
  t.mock.timers.tick(10000)
  assert.equal(await pending, false)
  assert.equal(await prepareStudies('4825,6157'), false)
  assert.equal(load.mock.callCount(), 1)
  assert.match(warn.mock.calls[0].arguments[0], /reload/i)
})
