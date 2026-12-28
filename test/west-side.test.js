import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places, unlisted } from '../src/geo.js'
import stations from '../src/west-views.json' with { type: 'json' }

const read = (...args) =>
  JSON.parse(
    execFileSync(process.execPath, args, {
      cwd: new URL('../', import.meta.url),
      maxBuffer: 4 * 1024 * 1024,
    }),
  )

test('West Side curb search reproduces every link with a single unlisted destination', () => {
  assert.deepEqual(read('scripts/west-views.js'), stations)
  assert.equal(stations.length, 62)
  const ids = new Set(stations.map(([id]) => id))
  for (let i = 59; i <= 110; i++) assert.ok(ids.has('west-' + i))
  for (const [id, name, x, z] of stations) {
    const matches = [...places, ...unlisted].filter((p) => p.walk === id)
    assert.equal(matches.length, 1)
    const [stop] = matches
    assert.ok(unlisted.includes(stop) && stop.streetView.entry)
    assert.equal(stop.name, name)
    assert.ok(Math.hypot(stop.x - x, stop.z - z) < 0.01)
  }
})

test('Block survey deduplicates BINs, keeps the five surveyed exceptions, and orders blocks south to north', () => {
  const blocks = read('scripts/west-side.js', '--plans')
  const rows = blocks.flatMap((b) => b.buildings)
  assert.ok(blocks.length > 150 && rows.length > 4500)
  assert.equal(new Set(rows.map((r) => r.bin)).size, rows.length)
  assert.ok(blocks.every((b, i) => !i || b.north >= blocks[i - 1].north))
  assert.equal(rows.filter((r) => r.study && r.sample).length, 5)
  assert.ok(rows.filter((r) => r.road?.every(Number.isFinite)).length > 4400)
  assert.ok(rows.every((r) => r.ring.length >= 6 && r.ring.length % 2 === 0))
})
