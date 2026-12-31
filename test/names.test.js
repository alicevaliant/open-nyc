import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { areas } from '../src/neighborhoods.js'
import { load, seek } from '../src/names/names.js'
import { plain } from '../src/names/words.js'
import { genericSign } from '../src/storefronts.js'
import { reviewed } from '../scripts/frontages.js'

const data = JSON.parse(gunzipSync(readFileSync('src/names/data/names.gz')))
const db = load(data, areas)
const suydam = { x: 6800, z: 1262 },
  square = { x: 1130, z: -2420 }
const top = (text, eye = suydam) => seek(db, text, eye)[0]

test('an address is the same address however it is written', () => {
  for (const [a, b] of [
    ['144 2nd Ave', '144 Second Avenue'],
    ['W 4th St.', 'west 4 street'],
    ['St. Nicholas Av', 'Saint Nicholas Avenue'],
    ["Katz's", 'Katzs'],
    ['María Hernández', 'maria hernandez'],
    ['B&H', 'b & h'],
    ['71-13 60th Ln', '71-13 60 LANE'],
  ])
    assert.equal(plain(a), plain(b))
})

test('the index is whole and inside the city', () => {
  const n = db.names.length
  assert.ok(n > 70000, String(n))
  for (const column of [db.shown, db.kind, db.street, db.area, db.facing, db.x, db.z]) assert.equal(column.length, n)
  for (let i = 0; i < n; i++)
    assert.ok(db.names[i] && Math.abs(db.x[i]) < 40000 && Math.abs(db.z[i]) < 40000 && db.kinds[db.kind[i]] && db.streets[db.street[i]] != null)
  assert.ok(db.shown.every((s) => !/^\d{3}[-. ]\d{3}[-. ]\d{4}$/.test(s)))
  assert.ok(db.stations.length > 400 && db.stations.every(({ row }) => row.id && row.routes && row.where != null))
  const c = db.corners
  assert.ok(c.a.length > 40000 && c.a.every((a, i) => a !== c.b[i] && db.streets[a] && db.streets[c.b[i]]))
})

test('nearly every shop sign we draw can be found, at its own wall', () => {
  const at = new Map()
  for (let i = 0; i < db.names.length; i++) if (db.facing[i]) at.set(Math.round(db.x[i] * 10) + ',' + Math.round(db.z[i] * 10), i)
  const signs = reviewed('.').signs.filter((s) => genericSign(s))
  const found = signs.filter(([x, z, angle, , name]) => {
    const i = at.get(Math.round(x * 10) + ',' + Math.round(z * 10))
    return i != null && db.names[i] === name && Math.abs((db.facing[i] - 4000) / 1000 - angle) < 0.001
  })
  assert.ok(found.length > 0.97 * signs.length, `${found.length} of ${signs.length}: run scripts/names.js`)
})

test('it finds what people type', () => {
  for (const [text, name, type, where] of [
    ['molasses', 'Molasses Books', 'shop', 'Bushwick'],
    ['rolos', "Rolo's", 'shop', 'Ridgewood'],
    ['vesleka', 'Veselka', 'shop'],
    ['144 second avenue', '144 2nd Avenue', 'address', 'East Village'],
    ['suydam & wilson', 'Suydam Street & Wilson Avenue', 'corner', 'Bushwick'],
    ['suydam wilson', 'Suydam Street & Wilson Avenue', 'corner', 'Bushwick'],
    ['bedford and n 7th', 'Bedford Avenue & North 7th Street', 'corner', 'Williamsburg'],
    ['ave b & 7th st', 'Avenue B & East 7th Street', 'corner', 'East Village'],
    ['knickerbocker ave', 'Knickerbocker Avenue', 'street', 'Bushwick'],
    ['halsey l', 'Halsey St', 'station', 'Ridgewood'],
    ['steinway', 'Steinway St', 'station', 'Astoria'],
    ['144 2nd Ave apt 4B', '144 2nd Avenue', 'address', 'East Village'],
    ['house of yes', 'House of Yes', 'shop', 'Bushwick'],
  ]) {
    const o = top(text)
    assert.ok(o, text)
    assert.equal(o.name, name, text)
    assert.equal(o.type, type, text)
    if (where) assert.equal(o.where, where, text)
  }
  assert.equal(seek(db, 'zzzyx qqqx', suydam).length, 0)
  assert.equal(seek(db, '   ', suydam).length, 0)
  const libraries = seek(db, 'libraries', suydam)
  assert.equal(libraries.length, 40)
  assert.ok(libraries.slice(0, 4).every((o) => o.kind === 'library'))
})

test('a kind of place means the nearest ones, and nearness follows you', () => {
  for (const text of ['bar', 'books', 'laundry', 'cafe']) {
    const near = seek(db, text, suydam).slice(0, 5)
    assert.ok(near.length === 5 && near.every((o) => o.far < 1600), `${text}: ${near.map((o) => Math.round(o.far))}`)
  }
  assert.notEqual(top('starbucks', suydam).i, top('starbucks', square).i)
  assert.ok(top('starbucks', square).far < 900)
})

test('the worker fetches only the local asset, not the query', async (t) => {
  const sent = [], urls = []
  globalThis.self = { postMessage: (data) => sent.push(data) }
  t.after(() => { delete globalThis.self })
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url)
    return new Response(readFileSync('src/names/data/names.gz'))
  })
  await import('../src/names/worker.js')
  await self.onmessage({ data: { url: 'names.gz', areas } })
  assert.ok(sent[0].ready)
  await self.onmessage({ data: { text: 'halsey l', eye: suydam } })
  assert.equal(sent[1].rows[0].id, 'L19')
  assert.deepEqual(urls, ['names.gz'])
  fetch.mock.mockImplementation(async () => new Response(null, { status: 404 }))
  await self.onmessage({ data: { url: 'missing.gz', areas } })
  assert.ok(sent[2].failed)
})

test('the finder shares startup, drops stale work and backs off on worker failure', async (t) => {
  const sent = []
  let worker, starts = 0, stops = 0
  globalThis.Worker = class {
    constructor() { worker = this; starts++ }
    terminate() { stops++ }
    postMessage(data) { sent.push(data) }
  }
  t.after(() => { delete globalThis.Worker })
  const { lookup } = await import('../src/names/client.js')
  assert.equal((await lookup('subway', suydam, AbortSignal.abort())).length, 0)
  assert.equal(starts, 0)
  const first = lookup('ha', suydam)
  const controller = new AbortController()
  const second = lookup('halsey', suydam, controller.signal)
  assert.equal((await first).length, 0)
  assert.equal(sent.length, 1)
  assert.ok(sent[0].url.endsWith('/data/names.gz'))
  worker.onmessage({ data: { ready: true } })
  assert.equal(sent[1].text, 'halsey')
  controller.abort()
  assert.equal((await second).length, 0)
  const third = lookup('halsey l', suydam)
  worker.onmessage({ data: { rows: [{ name: 'stale' }] } })
  assert.equal(sent[2].text, 'halsey l')
  worker.onmessage({ data: { rows: [{ name: 'current' }] } })
  assert.equal((await third)[0].name, 'current')
  const active = lookup('library', suydam)
  const pending = lookup('libraries', suydam)
  worker.onerror()
  assert.equal((await active).length, 0)
  assert.equal((await pending).length, 0)
  assert.equal((await lookup('libraries', suydam)).length, 0)
  assert.equal(starts, 1)
  assert.equal(stops, 1)

  // Even a worker that never responds is torn down, and a later lookup can retry.
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 60000)
  let expire
  t.mock.method(globalThis, 'setTimeout', (callback) => { expire = callback })
  const stalled = lookup('station', suydam)
  assert.equal(starts, 2)
  expire()
  assert.equal((await stalled).length, 0)
  assert.equal(stops, 2)
})
