import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { areas } from '../src/neighborhoods.js'
import { load, seek } from '../src/names/names.js'

const db = load(JSON.parse(gunzipSync(readFileSync('src/names/data/names.gz'))), areas)
const square = { x: 1130, z: -2420 }
const top = (query) => seek(db, query, square)[0]

test('a crossing keeps its two street names together in either order', () => {
  for (const query of ['3rd Avenue & 7th Street Brooklyn', '7th St at 3rd Ave Brooklyn']) {
    const corners = seek(db, query, square).filter((o) => o.type === 'corner')
    assert.equal(corners[0]?.name, '3rd Avenue & 7th Street', query)
    assert.ok(!corners.some((o) => o.name === '3rd Street & 7th Avenue'), query)
  }
  assert.equal(top('5th St / 5th Ave Brooklyn').name, '5th Avenue & 5th Street')
  assert.equal(top('corner of Forest Avenue and Broadway Staten Island').where, 'West New Brighton')
  assert.equal(top('Canal Street and Broadway').name, 'Broadway & Canal Street')
})

test('numbered corners and station lines are not house numbers', () => {
  for (const query of ['42nd and Broadway', '42 & Broadway', '42nd Broadway'])
    assert.equal(top(query).name, 'Broadway & West 42nd Street', query)
  assert.equal(top('42 Broadway').type, 'address')
  assert.equal(top('14 St F').id, 'D19')
  assert.equal(top('14th St A').id, 'A31')
  assert.equal(top('14 St 1').id, '132')
})

test('an explicit route matches actual service, not a numeral in the station name', () => {
  for (const [query, line] of [['1 train', '1'], ['F train', 'F'], ['subway 7', '7']]) {
    const rows = seek(db, query, square)
    assert.equal(rows[0]?.type, 'station', query)
    assert.ok(rows.every((o) => o.type !== 'station' || o.routes.split(' ').includes(line)), query)
  }
})

test('a borough selects the right street before distance chooses a crossing', () => {
  assert.equal(top('5th Ave Manhattan').name, '5th Avenue')
  assert.equal(top('14 St Brooklyn').name, '14th Street')
  const broadway = top('Broadway Staten Island')
  assert.equal(broadway.type, 'street')
  assert.equal(broadway.where, 'Port Richmond')
})

test('letters distinguish avenues, compact directions and Queens addresses', () => {
  for (const query of ['Avenue N & East 17th Street', 'E17th St @ Ave N'])
    assert.equal(top(query).name, 'Avenue N & East 17th Street', query)
  assert.equal(top('3323 Ave N').name, '3323 Avenue N')
  assert.equal(top('E149th St & 3rd Ave Bronx').name, '3rd Avenue & East 149th Street')
  assert.equal(top('12-27a 150th St').name, '12-27A 150th Street')
  assert.equal(top('12-27 150th St').name, '12-27 150th Street')
})
