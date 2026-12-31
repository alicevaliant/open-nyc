import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { describeBuilding, readBuilding } from '../src/building.js'
import { geographic, TILE } from '../src/geo.js'
import { studyNotes } from '../src/study.js'

const base = 'https://local.invalid/'

test('a selected wall and a map point use different evidence on a party line', async (t) => {
  const a = 1000011,
    b = 1000012
  const row = (bin, u) => [
    bin,
    420,
    1900,
    120,
    4,
    `${bin} WEST 5 STREET`,
    null,
    u,
    0,
    20,
    0,
    0,
    20,
    -20,
    0,
  ]
  const data = {
    'nyc.gz': [row(a, 0), row(b, 20)],
    'uses.gz': [[420, 'mixed']],
    'exteriors.gz': [
      [a, 'Brick'],
      [b, 'Glass'],
    ],
  }
  t.mock.method(
    globalThis,
    'fetch',
    async (url) => new Response(JSON.stringify(data[url.pathname.split('/').pop()] || [])),
  )
  const x = (21 * TILE) / 4096,
    z = (10 * TILE) / 4096
  const point = geographic(x, z)
  const hit = await readBuilding(base, { x, z, bin: a }, () => ({ bin: b }))
  assert.equal(hit.bin, a)
  assert.equal(hit.study, undefined)
  assert.equal(hit.borough, 'Manhattan')
  assert.equal(hit.title, `${a} West 5th Street`)
  assert.equal(hit.point.x, x)
  assert.equal(hit.ring.length, 4)
  assert.equal(hit.outlineArea, Math.round(((20 * TILE) / 4096) ** 2))
  assert.deepEqual(hit.architecture, ['LPC · Brick'])
  assert.match(hit.summary, /Lot: Mixed.*Built 1900.*4 floors.*12 m roof/)
  const map = await readBuilding(base, point, async () => {
    throw Error('no worker')
  })
  assert.equal(map.bin, b)
  assert.deepEqual(map.architecture, ['LPC · Glass'])
  assert.equal(await readBuilding(base, geographic(x, -100)), null)
  assert.deepEqual(describeBuilding({ bin: a }, [b, 'Glass']).architecture, [])
})

test('unassigned parts and superseding filings never borrow a footprint or its study', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('no request expected'))
  const notes = () => assert.fail('no study expected')
  for (const bin of [0, undefined, 1000000, 5000000]) {
    const info = await readBuilding(base, { bin, x: 1, z: 2 }, notes)
    assert.equal(info.title, 'Unidentified building')
    assert.equal(info.bin, undefined)
    assert.equal(info.ring, undefined)
  }
  const record = { bin: 1080217, address: '256 West 14th Street', floors: 10, source: 'Filing' }
  const info = await readBuilding(base, { bin: record.bin, record, x: 1, z: 2 }, notes)
  assert.equal(info.title, record.address)
  assert.equal(info.floors, 10)
  assert.equal(info.source, 'Filing')
  assert.equal(info.study, undefined)
  assert.equal(fetch.mock.callCount(), 0)
})

test('real Brooklyn wall and footprint return the same dated, limited study without a photo request', async (t) => {
  const origin = new URL('https://local.invalid/nyc/')
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(url.href.startsWith(origin.href + 'records/'))
    return new Response(
      readFileSync(new URL('../public/' + url.href.slice(origin.href.length), import.meta.url)),
    )
  })
  const x = (1822 * TILE) / 4096,
    z = (5109 * TILE) / 4096
  const wall = await readBuilding(origin, { x, z, bin: 3002219 }, studyNotes)
  assert.equal(wall.borough, 'Brooklyn')
  assert.match(wall.title, /135 Joralemon/)
  assert.ok(wall.bbl && wall.outlineArea > 0)
  const map = await readBuilding(origin, geographic(x, z), studyNotes)
  assert.equal(map.bin, wall.bin)
  assert.equal(map.study.sources[0].date, '1936-05-14')
  assert.match(map.study.sources[0].credit, /Abbott/)
  assert.match(map.study.sources[0].observed, /dormers/)
  assert.match(map.study.limits[0], /rear form/)
  assert.equal(map.study.fit, undefined)
  assert.equal(studyNotes(1000000), null)
  assert.match(studyNotes(1011370).sources[0].credit, /Tdorante10/)
})
