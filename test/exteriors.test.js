import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { buildingRecord, loadRecords } from '../src/records.js'
import { exteriorFacts, exteriors, wallFinish } from '../src/exteriors.js'
import { buildLayers, decode } from '../src/tiles.js'
import { surveyBatch } from '../src/block.js'
import { wallPlan, wallStyle } from '../src/facades.js'

const base = 'https://test.local/'
const load = (path) => readFileSync(new URL('../public/' + path, import.meta.url))

test('a real Brooklyn footprint gets its own material and style while survey picks retain the same BIN', async (t) => {
  const get = t.mock.method(
    globalThis,
    'fetch',
    async (url) => new Response(load(new URL(url).pathname.slice(1))),
  )
  const [walls, match] = await Promise.all([exteriors(base), loadRecords(base, 4825, 6160)])
  const bin = 3000060
  assert.equal((await buildingRecord(base, bin)).address, '52 HUDSON AVE')
  assert.equal(await buildingRecord(base, 3000000), null)
  assert.equal(await exteriors(base), walls)
  assert.equal(get.mock.callCount(), 3)
  const row = walls.get(bin)
  assert.deepEqual(row.slice(1, 4), ['Brick', 'Brownstone', 'Greek Revival'])
  assert.match(exteriorFacts(row).join(' '), /LPC · Brick · Brownstone/)
  assert.notDeepEqual(walls.get(bin - 1), row)
  const finish = wallFinish(row)
  const batches = buildLayers(
    decode(gunzipSync(load('harbor/14-4825-6160.gz'))),
    4825,
    6160,
    match,
    walls,
  )
  let sides = 0
  for (const { index, buildings, detail, tint } of batches) {
    for (let i = 0; i < buildings.length; i += 5) {
      if (buildings[i + 4] !== bin) continue
      for (let k = buildings[i + 2]; k < buildings[i + 3]; k++) {
        const a = index[k] * 3
        if (detail[a + 2] >= 5) continue
        assert.equal(Math.floor(detail[a + 1] / 2), finish.finish)
        assert.equal((tint[a] << 16) + (tint[a + 1] << 8) + tint[a + 2], finish.color)
        sides++
      }
    }
  }
  assert.ok(sides > 0)
  const mesh = surveyBatch(
    new Map([[bin, { row: {}, model: { positions: [0, 0, 0, 4, 0, 0, 4, 10, 0] } }]]),
    { bin, walls },
  )
  assert.deepEqual([...mesh.buildings], [0, 0, 0, 3, bin])
  assert.equal(Math.floor(mesh.detail[1] / 2), finish.finish)
  assert.equal(mesh.detail[2], 11)
  const empire = wallFinish(walls.get(1015862))
  assert.equal(empire.finish % 8, 2, 'limestone facing')
  assert.equal((empire.finish >> 3) & 3, 1, 'Art Deco')
})

test('snapshot BIN search is sorted and covers all five boroughs', async (t) => {
  const bytes = load('records/nyc.gz')
  const rows = JSON.parse(gunzipSync(bytes))
  const ids = new Map()
  for (let i = 0; i < rows.length; i++) {
    const bin = rows[i][0]
    if (i) assert.ok(rows[i - 1][0] < bin)
    ids.set(Math.floor(bin / 1e6), bin)
  }
  assert.deepEqual([...ids.keys()], [1, 2, 3, 4, 5])
  t.mock.method(globalThis, 'fetch', async () => new Response(bytes))
  for (const bin of ids.values())
    assert.equal((await buildingRecord('https://outer.test/', bin)).bin, bin)
})

test('unordered filing materials, structural frames, and missing records cannot invent specific finishes', async (t) => {
  const dob = (materials, types = 'STEEL FRAME') =>
    wallFinish([1000001, '', '', '', '', materials, types])
  for (const materials of ['GLASS; NATURAL STONE', 'NATURAL STONE; GLASS', ''])
    assert.equal(dob(materials).color, undefined)
  assert.equal(dob('MASONRY').kind, 1)
  assert.equal(dob('METAL; GLASS', 'CURTAIN WALL').kind, 2)
  const house = wallFinish([3000001, 'Wood Frame', '', '', 'Row House', '', ''])
  assert.equal(house.color, undefined)
  assert.equal(wallStyle(wallPlan(8, 12, 1, 18, 3, 1860, house.front).code).style, 'row')
  assert.equal(wallStyle(wallPlan(8, 12, 1, 0, 3, 1860, house.front).code).style, 'side')
  t.mock.method(globalThis, 'fetch', async () => new Response('missing', { status: 404 }))
  assert.equal((await exteriors('https://absent.test/')).size, 0)
})
