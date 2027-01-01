import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { PerspectiveCamera, Scene, TextureLoader } from 'three'
import { maxTiles } from '../src/budget.js'
import { ORIGIN, places, rad, TILE } from '../src/geo.js'

const hooks = registerHooks({
  load(url, context, next) {
    if (url.endsWith('/src/worker.js?worker'))
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default class { constructor() { return globalThis.tileWorker } }',
      }
    return next(url, context)
  },
})
const { stream } = await import('../src/world.js')
hooks.deregister()

function viewer(t, yaw, opening = false) {
  t.mock.method(TextureLoader.prototype, 'load', () => null)
  const sent = [],
    change = t.mock.fn()
  globalThis.document = { baseURI: 'https://example.org/' }
  globalThis.tileWorker = { postMessage: (tile) => sent.push(tile) }
  t.after(() => {
    delete globalThis.tileWorker
    delete globalThis.document
  })
  const scene = new Scene()
  const map = stream(scene, { uniforms: {} }, change, true)
  const { x, z, streetView } = places.find((p) => p.walk === 'duffy')
  const { pitch } = streetView
  const camera = new PerspectiveCamera(60, 1685 / 1299, 0.14, 10000)
  function draw(degrees) {
    const p = { x, z, pitch, y: 1.68, yaw: degrees * rad }
    camera.position.set(x, p.y, z)
    camera.rotation.set(-pitch, -p.yaw, 0, 'YXZ')
    const status = map.updateView(p, 30 * rad, camera.aspect, null, camera)
    assert.ok(scene.children.length <= maxTiles * 3)
    return status
  }
  function reply(error) {
    const { key } = sent.shift()
    if (error) return tileWorker.onmessage({ data: { key, error } })
    const empty = new Float32Array()
    const batch = { position: empty, detail: empty, tint: empty, index: empty, crowns: empty, roads: [] }
    tileWorker.onmessage({ data: { key, batches: [batch, batch, batch] } })
  }
  if (opening) return { map, sent, reply, draw, x, z, change }
  assert.ok(draw(yaw).pending)
  assert.equal(sent.length, 2)
  for (let i = 0; i < maxTiles; i++) {
    reply()
    assert.equal(draw(yaw).pending, i + 1 < maxTiles)
  }
  assert.equal(sent.length, 0)
  change.mock.resetCalls()
  function tile(x, y) {
    return map.tileAt((x - ORIGIN[0] + 0.5) * TILE, (y - ORIGIN[1] + 0.5) * TILE)
  }
  return { sent, draw, reply, change, tile }
}

test('a fleeting distant swap does not start another load; holding it still fills the cache', (t) => {
  const { sent, draw, reply, change, tile } = viewer(t, 30.9)
  for (let i = 0; i < 3; i++) {
    assert.ok(draw(31).pending)
    assert.equal(sent.length, 0)
    assert.ok(tile(4826, 6154).every((o) => !o.visible))
    assert.equal(draw(30.9).pending, false)
    assert.ok(tile(4826, 6154)[0].visible)
  }
  const status = draw(31)
  assert.equal(status.missing, 0)
  assert.ok(status.pending)
  assert.equal(change.mock.callCount(), 4, 'schedule a follow-up even if input stops')
  assert.ok(draw(31).pending)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].key, '4827,6156')
  reply()
  assert.equal(draw(31).pending, false)
  assert.ok(!tile(4826, 6154))
  assert.ok(tile(4827, 6156)[0].visible)
})

test('a turn revealing a closer tile loads it immediately and drops any stale reply', (t) => {
  const { sent, draw, reply } = viewer(t, 32.1)
  assert.equal(draw(32.2).missing, 1)
  assert.equal(sent[0].key, '4826,6157')
  reply()
  assert.equal(draw(32.1).pending, false)
  assert.equal(draw(32.2).missing, 1)
  assert.equal(sent[0].key, '4826,6157')
  reply()
  assert.equal(draw(32.2).pending, false)
})

test('a failed replacement respects the normal cooldown and retries without another wait', (t) => {
  const { sent, draw, reply } = viewer(t, 66)
  let now = 0
  t.mock.method(performance, 'now', () => now)
  t.mock.method(console, 'warn', () => {})
  assert.ok(draw(67).pending)
  assert.equal(sent.length, 0)
  assert.ok(draw(67).pending)
  reply('unavailable')
  const status = draw(67)
  assert.ok(status.failed && !status.pending)
  assert.equal(draw(66).failed, false)
  now = 14999
  assert.ok(draw(67).failed)
  assert.equal(sent.length, 0)
  now++
  assert.ok(draw(67).pending)
  assert.equal(sent[0].key, '4826,6158')
  reply()
  assert.equal(draw(67).pending, false)
})

for (const failed of [false, true]) {
  test(`cold Duffy opens only its own block, then resumes streaming (failure: ${failed})`, (t) => {
    const { map, sent, reply, draw, x, z, change } = viewer(t, 29.5, true)
    const target = { x, z, y: 1 }
    if (failed) t.mock.method(console, 'warn', () => {})
    assert.equal(map.prepareStreet(target), true)
    assert.equal(map.prepareStreet(target), true)
    assert.deepEqual(sent.map((t) => t.key), ['4824,6157'])
    assert.equal(map.tileAt(x, z), undefined)
    reply(failed ? 'unavailable' : null)
    assert.ok(change.mock.callCount())
    assert.equal(map.prepareStreet(target), false)
    assert.equal(!!map.tileAt(x, z), !failed)
    assert.equal(sent.length, 0)
    const status = draw(29.5)
    assert.equal(status.failed, failed)
    assert.ok(status.pending)
    assert.equal(sent.length, 2)
    assert.ok(sent.every((t) => t.key !== '4824,6157'))
  })
}
