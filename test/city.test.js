import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog, review, reviewed, shard } from '../scripts/frontages.js'
import { cityPlugin, compile } from '../scripts/city.js'
import { fitted as storefronts, genericSign } from '../src/storefronts.js'
import { detailWindow, side, cellKey } from '../src/detail-cells.js'

const wall = (x, block) => ({
  bin: 1234567,
  street: 'B Street',
  block,
  sign: [x, 0, 0, 5, 'Cafe', 'cafe'],
})
const shops = [wall(-1, '100001'), wall(0, '100002'), wall(12, '100002')]
const sample = [{ area: 'sample', shops }]
const edit = {
  id: '1234567-0-0',
  expected: 'Cafe',
  date: '2026-04-01',
  source: 'https://example.org/cafe',
  note: 'Right side when viewed from the curb.',
  style: { door: 'right' },
}

test('a reviewed surround can differ from the sign paint', () => {
  const task = catalog(sample).tasks.get('100002-b-street')
  const style = { base: '#fbf1de', frame: '#428563' }
  review(task, [{ ...edit, style }])
  assert.deepEqual(task.shops.find((shop) => shop.id === edit.id).edit.style, style)
})

test('workers own disjoint reproducible subsets independent of catalog order and completion', () => {
  const { tasks } = reviewed(),
    all = []
  for (let i = 1; i <= 8; i++) {
    const spec = `${i}/8`,
      group = shard(tasks, spec)
    assert.deepEqual(group, shard(tasks.toReversed(), spec).reverse())
    all.push(...group)
  }
  assert.equal(all.length, tasks.length)
  assert.equal(new Set(all).size, tasks.length)
  for (const bad of ['1', '0/1', '2/1', '1/0', 'a/b']) assert.throws(() => shard(tasks, bad))
})
test('wrong owners, stale names, duplicate edits, malformed evidence and unsupported geometry fail closed', () => {
  const task = () => catalog(sample).tasks.get('100002-b-street')
  for (const change of [
    { id: '1234567--100-0' },
    { expected: 'Old name' },
    { style: { door: 'behind' } },
    { style: { base: 'red' } },
    { style: { frame: '#123' } },
    { style: { depth: 8 } },
    { style: { canopy: 'round', awning: 'striped' } },
    { style: { canopy: 'square' } },
    { style: { rail: 'yes' } },
    { date: '2026-02-30' },
    { source: 'local.jpg' },
    { source: 'https://user:secret@example.org/' },
    { name: '' },
    { remove: true },
    { note: '' },
    { script: 'x' },
  ])
    assert.throws(() => review(task(), [{ ...edit, ...change }]))
  assert.throws(() => review(task(), [edit, edit]), /duplicate/)
  assert.throws(() => catalog([...sample, ...sample]), /Duplicate/)
})
test('two independent JSON changes compose without displacing a neighbor or leaking notes into the build', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'blocks-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'city/sample'), { recursive: true })
  mkdirSync(join(root, 'blocks'))
  const save = (path, data) => writeFileSync(join(root, path), JSON.stringify(data))
  save('city/sample/frontages.json', shops)
  const build = () => compile(reviewed(root)),
    before = build()
  save('blocks/100002-b-street.json', [edit])
  const one = build()
  assert.equal(one.index['-1,0'], before.index['-1,0'])
  assert.notEqual(one.index['0,0'], before.index['0,0'])
  const { style, ...e } = edit
  save('blocks/100001-b-street.json', [{ ...e, id: '1234567--100-0', remove: true }])
  const both = build()
  assert.equal(both.index['0,0'], one.index['0,0'])
  assert.equal(both.index['-1,0'], undefined)
  assert.deepEqual(
    reviewed(root).tasks.map((t) => t.done),
    [true, false],
  )
  assert.equal(JSON.stringify(both.shops).includes(e.source), false)
  assert.deepEqual(both.shops, [{ name: 'Cafe', street: 'B Street', hash: '#walk=shop:0,0,0' }])
  assert.deepEqual(JSON.parse(both.assets.get(both.index['0,0'])).signs, [
    [...shops[1].sign, style],
    shops[2].sign,
  ])
  save('blocks/random.json', [])
  assert.throws(build, /unexpected/)
})
test('a fresh contributor can prepare and check a face but cannot scaffold over existing work', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'pilot-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, 'city/area'), { recursive: true })
  writeFileSync(join(cwd, 'city/area/frontages.json'), JSON.stringify(shops))
  const id = '100002-b-street',
    path = join(cwd, 'blocks', id + '.json')
  const cli = (command) =>
    spawnSync(process.execPath, [resolve('scripts/blocks.js'), command, id], { cwd, encoding: 'utf8' })
  assert.match(cli('brief').stdout, /1234567-0-0/)
  assert.equal(cli('start').status, 0)
  const draft = readFileSync(path, 'utf8')
  assert.equal(JSON.parse(draft).length, 2)
  assert.equal(cli('check').status, 1)
  assert.equal(cli('start').status, 1)
  assert.equal(readFileSync(path, 'utf8'), draft)
  writeFileSync(path, JSON.stringify([edit]))
  assert.match(cli('check').stdout, /#walk=shop:0,0,0/)
  assert.match(cli('brief').stdout, /"reviewed":true/)
  assert.equal(cli('start').status, 1)
  assert.deepEqual(JSON.parse(readFileSync(path)), [edit])
})

test('the viewer gets only searchable shop names, streets and walk links', async () => {
  const plugin = cityPlugin()
  assert.equal(plugin.resolveId('virtual:tasks'), undefined)
  const code = plugin.load(plugin.resolveId('virtual:shops'))
  const { default: links } = await import(
    'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
  )
  assert.deepEqual(links, compile(reviewed()).shops)
  assert.ok(links.length > 0)
  for (const link of links) assert.deepEqual(Object.keys(link).sort(), ['hash', 'name', 'street'])
})

test('compiled cells own each sign and all fixtures once, even across negative grid lines', () => {
  const city = reviewed(),
    { assets, index } = compile(city)
  assert.equal(cellKey(-0.01, -side), '-1,-1')
  assert.equal(cellKey(0, -side - 0.01), '0,-2')
  let n = 0,
    h = 0,
    c = 0
  for (const [key, file] of Object.entries(index)) {
    const { signs, hydrants, curbs } = JSON.parse(assets.get(file))
    n += signs.length
    h += hydrants.length
    c += curbs.length
    for (const [x, z] of [...signs, ...hydrants]) assert.equal(cellKey(x, z), key)
  }
  assert.equal(n, city.signs.length)
  assert.equal(h, city.areas.flatMap((a) => a.hydrants).length)
  assert.equal(
    c,
    city.areas.flatMap((a) => a.curbs).reduce((sum, line) => sum + line.length - 1, 0),
  )
})
const at = (x) => ({ x, y: 1, z: 0 }),
  cell = (id) => ({ signs: [id], hydrants: [], curbs: [] })
test('crossing a seam in both directions retains the same display until eviction', async () => {
  let loads = 0,
    removed = 0
  const update = detailWindow(
    { '-1,0': 'store' },
    () => () => removed++,
    () => {},
    async (id) => {
      loads++
      return cell(id)
    },
  )
  update(at(-1))
  await setImmediate()
  const a = update(at(-1))
  assert.deepEqual(a.signs, ['store'])
  for (const x of [0, -1, 1, -1]) assert.equal(update(at(x)), a)
  assert.equal(loads, 1)
  assert.deepEqual(update(at(side)).signs, [])
  assert.equal(removed, 1)
  update(at(0))
  await setImmediate()
  assert.deepEqual(update(at(1)).signs, ['store'])
  assert.equal(loads, 2)
})
test('late loads after eviction and failed cells keep the shell; returning can retry', async () => {
  const jobs = []
  const update = detailWindow(
    { '0,0': 'a' },
    () => {},
    () => {},
    (_, signal) => new Promise((resolve, reject) => jobs.push({ resolve, reject, signal })),
  )
  update(at(0))
  update(at(4 * side))
  assert.ok(jobs[0].signal.aborted)
  update(at(0))
  jobs[0].resolve(cell('stale'))
  jobs[1].reject(Error('missing'))
  await setImmediate()
  assert.deepEqual(update(at(0)).signs, [])
  assert.equal(jobs.length, 2)
  update(at(4 * side))
  update(at(0))
  jobs[2].resolve(cell('fresh'))
  await setImmediate()
  assert.deepEqual(update(at(0)).signs, ['fresh'])
})
test('at most three fetches and one installation per draw, nine active cells regardless of city size', async () => {
  const index = {}
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) index[`${x},${z}`] = `${x},${z}`
  let loads = 0,
    installed = 0
  const update = detailWindow(
    index,
    () => {
      installed++
      return () => installed--
    },
    () => {},
    async (id) => {
      loads++
      return cell(id)
    },
  )
  update(at(0))
  assert.equal(loads, 3)
  for (let i = 1; i <= 9; i++) {
    await setImmediate()
    update(at(0))
    assert.equal(installed, i)
  }
  assert.equal(loads, 9)
  assert.equal(new Set(update(at(0)).signs).size, 9)
  update({ ...at(0), y: 500 })
  assert.equal(installed, 0)
})

test('the street window shares one hydrant sector across adjacent cells and keeps signs separate', async () => {
  const city = reviewed(),
    { index, assets } = compile(city, true)
  assert.ok(assets.size < 2000)
  const rows = Array.from(assets.values(), (file) => JSON.parse(file))
  assert.equal(
    rows.reduce((n, o) => n + o.hydrants.length, 0),
    city.areas.reduce((n, o) => n + o.hydrants.length, 0),
  )
  const update = detailWindow(
    { 'h-1,0': 'west', 'h0,0': 'east', '-1,0': 'sign' },
    () => {},
    () => {},
    async (id) => (id === 'sign' ? cell(id) : { hydrants: [id], signs: [], curbs: [] }),
  )
  update(at(-1))
  await setImmediate()
  for (let i = 0; i < 3; i++) update(at(-1))
  assert.deepEqual(update(at(-1)).hydrants.sort(), ['east', 'west'])
  assert.deepEqual(update(at(-1)).signs, ['sign'])
  assert.deepEqual(update(at(2 * side)).hydrants, ['east'])
})

test('each custom shop replaces only its own fitted sign and keeps its old walk link', () => {
  const { signs } = reviewed()
  assert.ok(storefronts.every((s) => s.stop?.walk))
  const covered = signs.filter((s) => !genericSign(s))
  assert.equal(covered.length, 13)
  for (const [x, z, angle, , name] of covered) {
    const matches = storefronts.filter((s) => s.hash === `#walk=shop:${x},${z},${angle}`)
    assert.deepEqual(
      matches.map((s) => s.stop.name),
      [name === 'Cafe Fred' ? 'Strand Book Store' : name === 'cubbyhole' ? 'Cubbyhole' : name],
    )
  }
})
