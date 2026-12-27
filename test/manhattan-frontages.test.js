import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { manhattan, villageDisk } from '../src/manhattan-region.js'
import { cellKey } from '../src/detail-cells.js'
import { project } from '../src/geo.js'
import { footprintIndex, recordAt } from '../src/records.js'
import { validBin } from '../src/roofs.js'
import { uptown } from '../src/uptown.js'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url))
const shops = (area) => JSON.parse(read(`city/${area}/frontages.json`))
const areas = ['midtown', 'downtown']

test('Manhattan work areas retain both shores, but not neighboring islands or boroughs', () => {
  const at = (lon, lat) => {
    const { x, z } = project(lon, lat)
    return manhattan(x, z)
  }
  assert.equal(at(-74.0018, 40.754), 'midtown') // Hudson Yards
  assert.equal(at(-73.965, 40.758), 'midtown') // Sutton Place
  assert.equal(at(-73.982, 40.715), 'downtown') // Lower East Side
  assert.equal(at(-74.017, 40.703), 'downtown') // Battery
  assert.equal(at(-73.9604, 40.751), null) // South end of Roosevelt Island
  assert.equal(at(-73.995, 40.702), null) // Brooklyn Bridge Park
  assert.equal(at(-74.0169, 40.6895), null) // Governors Island
  assert.equal(at(-74.03, 40.762), null) // New Jersey
  assert.equal(manhattan(500, -3152), 'midtown') // Exactly north = 3000
  assert.equal(manhattan(500, -3151.99), 'downtown')
  assert.equal(manhattan(1750, -6032), 'midtown') // Exactly north = 6125
  assert.equal(manhattan(1750, -6032.01), null)
  assert.equal(uptown(1750, -6032.01), true)
})

test('fitted doors have one district and a matching NYC building and tax block behind them', () => {
  const { cells } = footprintIndex(JSON.parse(gunzipSync(read('public/records/nyc.gz'))))
  for (const area of areas) {
    const covered = new Set()
    for (const { sign, bin, block, street } of shops(area)) {
      const [x, z, angle] = sign
      covered.add(cellKey(x, z))
      assert.equal(manhattan(x, z), area)
      assert.ok(!uptown(x, z) && !villageDisk(x, z))
      assert.ok(Math.hypot(x - 2220.88, z + 4263.44) > 70)
      assert.ok(Math.hypot(x + 601.725, z - 793.625) > 25)
      assert.ok(![1016278, 1035381, 1078981].includes(bin))
      assert.ok(validBin(bin) && bin < 2000000 && street)
      assert.match(block, /^1\d{5}$/)
      const owner = [1.5, 3, 5]
        .map((d) => recordAt(cells, { x: x - d * Math.sin(angle), z: z + d * Math.cos(angle) }))
        .find((r) => r?.bin)
      assert.equal(owner?.bin, bin)
      assert.equal(String(Math.floor(owner.bbl / 10000)), block)
    }
    assert.ok(covered.size > 150)
    assert.ok(covered.has(area === 'midtown' ? '6,-22' : '-3,4'))
  }
})

test('new slots clear existing and new signs across tile, area and Village seams', () => {
  // Check even slots currently hidden by reviews. Sweep in x independently
  // of the generator's POI tile ownership and the viewer's detail cells.
  const all = [...areas, 'village', 'uws', 'ues', 'harlem']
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
