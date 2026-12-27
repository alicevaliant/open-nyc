import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { cellKey } from '../src/detail-cells.js'
import { districtAt } from '../src/district-areas.js'
import { footprintIndex, recordAt } from '../src/records.js'
import { validBin } from '../src/roofs.js'
import { reserved } from '../src/uptown.js'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url))
const records = (key) => JSON.parse(gunzipSync(read(`public/records/${key}.gz`)))
const shops = (area) => JSON.parse(read(`city/${area}/frontages.json`))
const areas = ['bushwick', 'ridgewood', 'harlem-north']

test('each district frontage faces a street and has an unambiguous NYC owner in its borough', () => {
  const rows = records('nyc')
    .concat(records('districts'))
    .sort((a, b) => a[0] - b[0])
  const { cells } = footprintIndex(rows)
  for (const [area, borough, minCells, anchor] of [
    ['bushwick', 3, 85, '33,6'], // Myrtle–Wyckoff
    ['ridgewood', 4, 55, '38,2'], // Fresh Pond Road
    ['harlem-north', 1, 55, '20,-54'], // West 145th Street
  ]) {
    const covered = new Set()
    for (const {
      sign: [x, z, angle],
      bin,
      block,
      street,
    } of shops(area)) {
      covered.add(cellKey(x, z))
      assert.equal(districtAt(x, z), area === 'harlem-north' ? 'harlem' : area)
      assert.ok(street && !reserved(x, z))
      assert.ok(validBin(bin) && Math.floor(bin / 1000000) === borough)
      assert.match(block, /^\d{6}$/)
      assert.equal(Number(block[0]), borough)
      const owner = [1.5, 3, 5]
        .map((d) => recordAt(cells, { x: x - d * Math.sin(angle), z: z + d * Math.cos(angle) }))
        .find((r) => r?.bin)
      assert.equal(owner?.bin, bin)
      assert.equal(String(Math.floor(owner.bbl / 10000)), block)
    }
    assert.ok(covered.size >= minCells && covered.has(anchor), area)
  }
})

test('new signs clear neighbors at shared edges and all original slots, including hidden signs', () => {
  const prior = ['broadway', 'village', 'uws', 'ues', 'harlem', 'midtown', 'downtown']
  const all = [...prior, ...areas]
    .flatMap((area) => shops(area).map(({ sign }) => ({ sign, added: areas.includes(area) })))
    .sort((a, b) => a.sign[0] - b.sign[0])
  for (const [
    i,
    {
      sign: [x, z, , width, name],
      added,
    },
  ] of all.entries()) {
    for (let j = i + 1; j < all.length && all[j].sign[0] < x + 25; j++) {
      if (!added && !all[j].added) continue
      const [a, b, , w, n] = all[j].sign
      const distance = Math.hypot(a - x, b - z)
      assert.ok(distance >= (width + w) / 2 + 0.18)
      if (distance < 25) assert.notEqual(name.toLowerCase(), n.toLowerCase())
    }
  }
})
