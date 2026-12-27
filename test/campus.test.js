import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { places } from '../src/geo.js'
import { decode } from '../src/tiles.js'
const data = (x, y) => gunzipSync(readFileSync(`public/harbor/14-${x}-${y}.gz`))
import { buildLayers } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { tileMatcher, footprintIndex } from '../src/records.js'
import { shellFor } from '../src/inventory.js'
const records = (n) => JSON.parse(gunzipSync(readFileSync('public/records/' + n + '.gz')))
let { cells } = footprintIndex(records('nyc')),
  walls = new Map(records('exteriors').map((r) => [r[0], r])),
  uses = new Map(records('uses')),
  lots = records('parking')
const build = (x, y) =>
  buildLayers(decode(data(x, y)), x, y, tileMatcher(cells, x, y), walls, uses, {
    lots: lots[x + ',' + y],
    replacement: shellFor(x + ',' + y),
  })
import { libertyPark } from '../src/liberty-park.js'
import { pac } from '../src/wtc-north.js'
import { plaza } from '../src/plaza.js'
import { inPool, poolCenters, poolCos as c, poolSin as s } from '../src/memorial.js'
import { walkSurface } from '../src/blocks.js'
import { underOculus } from '../src/oculus.js'
import { landing } from '../src/walk.js'
let bs = build(4823, 6160)
const surfaces = bs.map((b) => indexSurface(b.position, b.index)),
  extras = Object.entries({ plaza, libertyPark, pac }).map(([name, f]) => walkSurface(name, f()))
function ground(x, z) {
  if (inPool(x, z, 27.9)) return 2
  let h = surfaces.reduce((h, f) => f(x, z, h), -2)
  return extras.reduce((h, f) => f(x, z, h), underOculus(x, z) ? -0.68 : h)
}
test('both voids cut through the terrain and plaza, never through an unrelated building', () => {
  for (const [x, z] of poolCenters) {
    for (let i = -25; i <= 25; i++)
      for (let j = -25; j <= 25; j++) {
        const h = [...surfaces, ...extras].reduce(
          (h, f) => f(x + c * i - s * j, z + s * i + c * j, h),
          -Infinity,
        )
        assert.ok(h < -9.8 && h > -16)
        if (i === 0 && j === 0) assert.ok(h < -15.9)
      }
  }
  const select = shellFor('4823,6160')
  assert.equal(select(2761751500, { x: 2337, y: 1004 }, 4096), null)
  assert.equal(select(2761751500, { x: 2397, y: 1009 }, 4096), false)
})
test('the eight campus walks start at their exact entry on actual street, plaza and elevated park geometry', () => {
  for (const id of [
    'memorial',
    'south-pool',
    'glade',
    'survivor-tree',
    'pac',
    'oculus',
    'museum',
    'liberty-park',
  ]) {
    const p = places.find((p) => p.walk === id)
    assert.equal(landing([], p, ground)?.x, p.x, id)
  }
})
test('the north campus replaces the speculative extrusion and both overlapping Seven shells', () => {
  const pick = shellFor('4823,6160')
  const site = pick(2780336072, { x: 2859, y: 443 }, 4096)(),
    seven = pick(15473517342, { x: 2536, y: 39 }, 4096)()
  assert.equal(pick(15307404182, { x: 2510, y: 178 }, 4096), false)
  for (const [batch, h] of [
    [site, 58.48],
    [seven, 228],
  ]) {
    const { position, index } = batch
    assert.ok(
      position.every(Number.isFinite) &&
        index.length < 30000 &&
        index.every((i) => 3 * i < position.length),
    )
    assert.ok(Math.abs(Math.max(...position.filter((_, i) => i % 3 === 1)) - h) < 0.01)
  }
})
test('Flatiron and both east WTC towers remain pickable as single detailed shells', () => {
  function check(meshes, bin) {
    const matches = []
    for (let { buildings: b } of meshes)
      for (let i = 4; i < b.length; i += 5) if (b[i] === bin) matches.push(b[i - 1] - b[i - 2])
    // A separate 25 m corner shaft at 4 WTC (2780394500) shares the BIN.
    assert.equal(matches.filter((n) => n > 3000).length, 1)
    assert.deepEqual(
      matches.filter((n) => n <= 3000),
      bin === 1088795 ? [30] : [],
    )
  }
  check(bs, 1088795)
  check(bs, 1088797)
  check(build(4824, 6158), 1016278)
})
