import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { reviewed } from '../scripts/frontages.js'
import { surveyQueue } from '../scripts/survey-queue.js'
import { bundled } from '../src/data.js'
import { cellKey } from '../src/detail-cells.js'
import { ORIGIN } from '../src/geo.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }
import terrace from '../surveys/sylvan-lots.json' with { type: 'json' }

function checkQueue(jobs, kind, count) {
  assert.equal(jobs.length, count)
  for (const key of ['bin', 'cell', ...(kind === 'frontage' ? ['face', 'id'] : [])])
    assert.equal(new Set(jobs.map((job) => job[key])).size, count, key)
  for (const job of jobs) {
    assert.equal(job.kind, kind)
    assert.ok(Number.isInteger(job.bin) && job.bin > 0)
    assert.match(job.cell, /^-?\d+,-?\d+$/)
    assert.equal(typeof job.address, 'string')
    assert.ok(job.address.trim())
  }
}

test('50 frontage jobs own exact unreviewed wall slots in different faces, cells and BINs', () => {
  const jobs = surveyQueue('frontage', 50),
    wide = surveyQueue('frontage', 500)
  checkQueue(jobs, 'frontage', 50)
  checkQueue(wide, 'frontage', 500)
  assert.deepEqual(wide.slice(0, 50), jobs)
  assert.ok(new Set(jobs.map((j) => Math.floor(j.bin / 1000000))).size >= 3)
  const tasks = new Map(reviewed().tasks.map((t) => [t.id, t]))
  for (const { face, id, expected, address, bin, cell } of jobs) {
    const shop = tasks.get(face)?.shops.find((s) => s.id === id)
    assert.ok(shop, id)
    assert.equal(shop.reviewed, false)
    assert.equal(shop.name, expected)
    assert.equal(shop.address, address)
    assert.equal(shop.bin, bin)
    assert.equal(cellKey(shop.x, shop.z), cell)
  }
})

const records = (source) =>
  JSON.parse(gunzipSync(readFileSync(new URL(`../public/records/${source}.gz`, import.meta.url))))

test('50 distinct building leads locate address-bearing city footprints in bundled OFM tiles', () => {
  const jobs = surveyQueue('building', 50),
    wide = surveyQueue('building', 500)
  checkQueue(jobs, 'building', 50)
  checkQueue(wide, 'building', 500)
  assert.deepEqual(wide.slice(0, 50), jobs)
  assert.ok(new Set(jobs.map((j) => Math.floor(j.bin / 1000000))).size >= 5)
  assert.ok(new Set(jobs.map((j) => j.tile.join(','))).size >= 40)
  const studied = new Set([1061938, ...parts.map((p) => p.bin), ...terrace.map((p) => p.bin)])
  assert.ok(wide.every(({ bin }) => !studied.has(bin)))
  const wanted = new Set(jobs.map((j) => j.bin))
  const local = new Map()
  for (const source of ['nyc', 'districts'])
    for (const row of records(source)) if (wanted.has(row[0])) local.set(row[0], row)
  for (const {
    bin,
    address,
    cell,
    tile: [x, y],
  } of jobs) {
    assert.ok(bundled(14, x, y))
    assert.ok(existsSync(new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url)))
    const row = local.get(bin) ?? records(`bins/${x}-${y}`).find((r) => r[0] === bin)
    assert.ok(row, bin)
    // Address is attribute 6 (one-based), followed by the optional building name.
    assert.equal(address, row[5])
    const [u, v] = row.slice(7, 9)
    assert.deepEqual([x, y], [ORIGIN[0] + Math.floor(u / 4096), ORIGIN[1] + Math.floor(v / 4096)])
    assert.equal(cell, `${Math.floor(u / 512)},${Math.floor(v / 512)}`)
  }
})

test('unknown survey kinds and counts outside the integer range 1–500 fail before generating jobs', () => {
  for (const kind of [undefined, 'shops', 'Building']) assert.throws(() => surveyQueue(kind, 50), /kind/)
  for (const count of [undefined, 0, 501, 3.5, '50', NaN, Infinity])
    assert.throws(() => surveyQueue('frontage', count), /count.*1 to 500/)
})
