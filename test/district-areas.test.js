import assert from 'node:assert/strict'
import test from 'node:test'
import { districtAt, districtCells } from '../src/district-areas.js'
import { cellKey } from '../src/detail-cells.js'
import { project } from '../src/geo.js'
import { uptown } from '../src/uptown.js'

function lookup(lon, lat) {
  const { x, z } = project(lon, lat)
  return districtAt(x, z)
}

test('both Bushwick NTAs, Ridgewood and all seven Harlem NTAs include parkland', () => {
  assert.equal(lookup(-73.9231, 40.7032), 'bushwick') // Maria Hernandez Park
  assert.equal(lookup(-73.9072, 40.6918), 'bushwick')
  assert.equal(lookup(-73.9012, 40.7047), 'ridgewood')
  assert.equal(lookup(-73.962, 40.807), 'harlem') // Morningside Heights
  assert.equal(lookup(-73.956, 40.815), 'harlem') // Manhattanville
  assert.equal(lookup(-73.9466, 40.8248), 'harlem') // Hamilton Heights-Sugar Hill
  assert.equal(lookup(-73.949, 40.809), 'harlem')
  assert.equal(lookup(-73.94, 40.818), 'harlem')
  assert.equal(lookup(-73.94845, 40.787), 'harlem')
  assert.equal(lookup(-73.944, 40.8047), 'harlem') // Marcus Garvey Park
  assert.ok(uptown(4538.69, -10655.93))
  assert.equal(districtAt(4538.69, -10655.93), 'harlem') // Apollo, in both surveys
  assert.equal(districtAt(6516.44, -9626.18), 'harlem') // detached 40 m² East Harlem polygon
})

test('neighboring NTAs and water inside the survey envelopes remain out of scope', () => {
  assert.equal(lookup(-73.942, 40.708), null)
  assert.equal(lookup(-73.901, 40.716), null)
  assert.equal(lookup(-73.88, 40.703), null)
  assert.equal(lookup(-73.942, 40.833), null)
  assert.equal(lookup(-73.929, 40.793), null)
  assert.equal(lookup(-73.9214, 40.796), null) // Randall’s Island
  assert.equal(districtAt(0, 0), null)
})

test('one owner across a borough line, no crack between the Bushwick halves', () => {
  assert.equal(districtAt(7897.445, 1651.2605), 'bushwick')
  assert.equal(districtAt(7897.465, 1651.2605), 'ridgewood')
  for (const dx of [-0.01, 0, 0.01]) assert.equal(districtAt(6804.1175 + dx, 2061.1965), 'bushwick')
})

test('inventory includes border slivers, sharing cells but not point ownership', () => {
  const { bushwick, ridgewood, harlem } = districtCells
  assert.deepEqual([bushwick.length, ridgewood.length, harlem.length], [119, 101, 262])
  assert.equal(new Set([...bushwick, ...ridgewood, ...harlem]).size, 464)
  const border = cellKey(7897.455, 1651.2605)
  assert.ok(bushwick.includes(border) && ridgewood.includes(border))
  assert.equal(districtAt(6742, -5), 'ridgewood')
  assert.ok(ridgewood.includes('29,-1')) // just 195 m² north of z = 0
  assert.ok(harlem.includes('12,-47')) // 13 m² of waterfront
})
