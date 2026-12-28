import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { allRoutes } from '../src/metro-routes.js'
import {
  boroughName,
  filterStations,
  finderResults,
  normalizeText,
  routeCounts,
  servesAnyRoute,
  stationInfo,
  stationRoutes,
  structureLabel,
  toggleRoute,
} from '../src/station-finder.js'

const network = JSON.parse(
  gunzipSync(readFileSync(new URL('../public/subway/network.gz', import.meta.url))),
)
const real = Object.entries(network.stations).map(([id, [name, , , structure, routes, borough]]) => ({
  id,
  name,
  structure,
  routes,
  borough,
  entries: network.entrances.filter(([stop]) => stop === id).map(([, , , type]) => ({ type })),
  islands: id === '635' || id === 'R20' ? 2 : 1,
}))

const sample = [
  {
    id: 'A',
    name: 'Union Square',
    routes: 'L N Q R W',
    borough: 'M',
    structure: 'Subway',
    entries: [{ type: 'Stair' }],
  },
  {
    id: 'B',
    name: 'Union St',
    routes: 'R',
    borough: 'Bk',
    structure: 'Subway',
    entries: [{ type: 'Stair' }, { type: 'Elevator' }],
  },
  {
    id: 'C',
    name: 'Grand Central-42 St',
    routes: '4 5 6 7 S',
    borough: 'M',
    structure: 'Subway',
    entries: [],
  },
  {
    id: 'R20',
    name: '14 St-Union Sq',
    routes: 'N Q R W',
    borough: 'M',
    structure: 'Subway',
    entries: [{ type: 'Stair' }],
    islands: 2,
  },
  {
    id: '635',
    name: '14 St-Union Sq',
    routes: '4 5 6',
    borough: 'M',
    structure: 'Subway',
    entries: [{ type: 'Stair' }],
    islands: 2,
  },
  {
    id: 'E1',
    name: 'Coney Island-Stillwell Av',
    routes: 'D F N Q',
    borough: 'Bk',
    structure: 'Elevated',
    entries: [{ type: 'Stair' }],
  },
]

test('search text, borough and structure labels normalize predictably', () => {
  assert.equal(normalizeText('  St. John’s — Ünïon  '), 'st john s union')
  assert.equal(boroughName('M'), 'Manhattan')
  assert.equal(boroughName('Bx'), 'Bronx')
  assert.equal(boroughName('Bk'), 'Brooklyn')
  assert.equal(boroughName('Q'), 'Queens')
  assert.equal(structureLabel('Subway'), 'Underground')
  assert.equal(structureLabel('Elevated'), 'Elevated')
  assert.deepEqual(stationRoutes({ routes: 'N Q R W' }), ['N', 'Q', 'R', 'W'])
  assert.deepEqual(stationRoutes({ routes: '7 7X' }), ['7'])
  assert.equal(servesAnyRoute(sample[2], ['7X']), true)
  assert.equal(servesAnyRoute(sample[2], ['L']), false)
})

test('filter combines text tokens with route selection and ranks names', () => {
  const union = filterStations(sample, { query: 'union' })
  assert.deepEqual(
    union.map((s) => s.name),
    ['Union Square', 'Union St', '14 St-Union Sq', '14 St-Union Sq'],
  )
  assert.deepEqual(
    filterStations(sample, { query: 'union sq' }).map((s) => s.id),
    ['A', '635', 'R20'],
  )
  assert.deepEqual(
    filterStations(sample, { query: 'brooklyn' }).map((s) => s.id),
    ['E1', 'B'],
  )
  assert.deepEqual(
    filterStations(sample, { query: 'r20' }).map((s) => s.id),
    ['R20'],
  )
  assert.deepEqual(
    filterStations(sample, { query: 'elevated' }).map((s) => s.id),
    ['E1'],
  )
  assert.deepEqual(
    filterStations(sample, { routes: ['7'] }).map((s) => s.id),
    ['C'],
  )
  assert.deepEqual(
    filterStations(sample, { routes: ['L', '4'] }).map((s) => s.id),
    ['635', 'C', 'A'],
  )
  assert.deepEqual(filterStations(sample, { query: 'zzz' }), [])
})

test('active station is not returned as a false positive outside a filter', () => {
  const mismatch = finderResults(sample, { routes: ['7'], selectedId: 'R20' })
  assert.equal(mismatch.mismatch, true)
  assert.equal(mismatch.total, 1)
  assert.deepEqual(
    mismatch.rows.map((s) => s.id),
    ['C'],
  )
  const matched = finderResults(sample, { routes: ['7'], selectedId: 'C' })
  assert.equal(matched.mismatch, false)
  assert.deepEqual(matched.rows, mismatch.rows)
  const truncated = finderResults(sample, { selectedId: 'R20', limit: 1 })
  assert.equal(truncated.total, sample.length)
  assert.equal(truncated.mismatch, false)
  assert.equal(truncated.truncated, true)
  assert.equal(truncated.rows.length, 1)
})

test('route toggles are immutable and canonical, and counts cover every station', () => {
  const selected = toggleRoute([], '7X')
  assert.deepEqual(selected, ['7'])
  const both = toggleRoute(selected, '4')
  assert.deepEqual(both, ['4', '7'])
  assert.deepEqual(toggleRoute(both, '7'), ['4'])
  assert.deepEqual(selected, ['7'])
  const counts = routeCounts(sample)
  assert.equal(counts.L, 1)
  assert.equal(counts['4'], 2)
  assert.equal(counts['7'], 1)
})

test('station info reports structure, borough, entrances and islands', () => {
  const info = stationInfo(sample[3])
  assert.equal(info.name, '14 St-Union Sq')
  assert.equal(info.id, 'R20')
  assert.deepEqual(info.routes, ['N', 'Q', 'R', 'W'])
  assert.equal(info.structure, 'Underground')
  assert.equal(info.borough, 'Manhattan')
  assert.equal(info.entrances, 1)
  assert.equal(info.islands, 2)
  assert.equal(info.summary, 'Underground · Manhattan · 1 mapped entrance · 2 island platforms')
  assert.equal(
    stationInfo(sample[4]).summary,
    'Underground · Manhattan · 1 mapped entrance · 2 island platforms',
  )
  assert.equal(stationInfo(sample[5]).summary, 'Elevated · Brooklyn · 1 mapped entrance')
})

test('real network stations filter against every published route', () => {
  const routes = allRoutes(network)
  assert.deepEqual(
    routes,
    [...routes].sort((a, b) => a.localeCompare(b)),
  )
  assert.equal(routes.length, 23)
  const counts = routeCounts(real)
  for (const route of routes) {
    const matches = filterStations(real, { routes: [route] })
    assert.ok(matches.length > 0, route)
    assert.equal(matches.length, counts[route], route)
    assert.ok(
      matches.every((s) => servesAnyRoute(s, [route])),
      route,
    )
  }
  const union = filterStations(real, { query: '14th Street Union Square', routes: ['4'] })
  assert.deepEqual(
    union.map((s) => s.id),
    ['635'],
  )
  assert.equal(stationInfo(real.find((s) => s.id === 'R20')).entrances, 6)
})
