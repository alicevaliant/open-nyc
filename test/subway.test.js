import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { relay } from '../scripts/relay.js'
import { along, heading, nearestStation, railGraph, flare, trainOffset } from '../src/rail.js'
import { trainPose } from '../src/cutaway.js'
import { feedStatus, subscribe } from '../src/subway-feed.js'

const bytes = (file) => readFileSync(new URL('../public/subway/' + file, import.meta.url))
const network = JSON.parse(gunzipSync(bytes('network.gz')))
const graph = railGraph(network)

test('Union Square: five islands on two levels with four-track approaches aligned to the platform', () => {
  const [west, east, lower] = ['R20', '635', 'L03'].map((id) => graph.stops.get(id))
  assert.deepEqual([west.islands, east.islands, lower.islands], [2, 2, 1])
  assert.ok(lower.y < Math.min(west.y, east.y) - 7)
  assert.equal(nearestStation(graph, west), west)
  assert.equal(west.entries.length + east.entries.length, 12)
  assert.ok(trainOffset('6', 1) > trainOffset('4', 1) + 8)
  assert.equal(graph.paths.size, network.segments.length)
  for (const [seg, path] of graph.paths) {
    assert.ok(path.length > 0)
    const a = along(path, 0),
      b = along(path, path.length)
    for (const k of ['x', 'y', 'z']) {
      assert.ok(Math.abs(path.from[k] - a[k]) < 0.001)
      assert.ok(Math.abs(path.to[k] - b[k]) < 0.001)
    }
    if (!seg.slice(1, 3).includes('635')) continue
    const s = path.from === east ? 70 : path.length - 70
    const { dx, dz } = along(path, s)
    assert.equal(flare(path, s), 1)
    assert.ok(Math.abs(dx * Math.cos(heading(east)) - dz * Math.sin(heading(east))) < 0.001)
  }
})

test('relay forwards only fixed groups, coalesces simultaneous gets, preserves bytes and expires', async () => {
  const sample = bytes('sample/bdfm.pb')
  let now = 0,
    hits = 0
  const handler = relay(
    async (url) => {
      assert.equal(url, 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-bdfm')
      hits++
      return new Response(sample)
    },
    () => now,
  )
  async function request(url, method = 'GET') {
    let body
    await handler(
      { url, method },
      {
        setHeader() {},
        end(b) {
          body = b
        },
      },
      () => {
        body = 'skipped'
      },
    )
    return body
  }
  const path = '/subway/live/bdfm.pb'
  assert.equal(await request(path, 'POST'), 'skipped')
  assert.equal(await request('/subway/live/fake.pb'), 'skipped')
  assert.equal(await request(path + '?other'), 'skipped')
  assert.equal(await request('/subway/config.json'), '{"live":true}')
  const results = await Promise.all([request(path), request(path)])
  assert.equal(hits, 1)
  for (const b of results) assert.deepEqual(Buffer.from(b), sample)
  now = 20000
  await request(path)
  assert.equal(hits, 2)
})

test('reports delayed by more than one minute carry a warning', () => {
  assert.match(feedStatus(100, 160, true, false), /^Live/)
  assert.match(feedStatus(100, 161, true, false), /^Delayed/)
  assert.match(feedStatus(100, 100, true, true), /partial/)
  assert.match(feedStatus(100, 161, false, false), /not live/)
  assert.match(feedStatus(0, 161, true, true), /unavailable/)
})

function page(t) {
  globalThis.document = Object.assign(new EventTarget(), {
    baseURI: 'https://example.org/nyc/',
    hidden: false,
  })
  t.after(() => delete globalThis.document)
}

test('private coordinates skip live config and requests, retaining two opposite stopped Q trains', async (t) => {
  page(t)
  const urls = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url.href)
    return new Response(bytes(url.pathname.split('/subway/')[1]))
  })
  const ready = Promise.withResolvers()
  const stop = subscribe(network, true, (trains, status) => ready.resolve({ trains, status }))
  const { trains, status } = await ready.promise
  stop()
  assert.equal(urls.length, 7)
  assert.ok(urls.every((url) => url.startsWith(document.baseURI + 'subway/sample/')))
  assert.match(status, /Snapshot · not live/)
  const q = trains.filter((t) => t.stop === 'R20' && t.route === 'Q').map((t) => trainPose(graph, t))
  assert.equal(q.length, 2)
  assert.ok(q[0].dz * q[1].dz < -0.9)
  assert.ok(trains.some((t) => t.stop === 'L03'))
})

test('a hidden tab waits, closing aborts all pending requests and suppresses late updates', async (t) => {
  page(t)
  document.hidden = true
  const pending = [],
    resume = Promise.withResolvers()
  let changes = 0
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    pending.push(signal)
    await resume.promise
    return new Response(bytes('sample/g.pb'))
  })
  const stop = subscribe(network, true, () => changes++)
  assert.equal(pending.length, 0)
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(pending.length, 7)
  stop()
  assert.ok(pending.every((s) => s.aborted))
  resume.resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(changes, 0)
})
