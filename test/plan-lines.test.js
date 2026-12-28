import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { searchPlaces, stationAt, subwayData, subwayLayer } from '../src/plan-subway.js'
import { prepareLines, lineLayer, linePaths } from '../src/plan-lines.js'
import { allRoutes, canonicalRoute, routeColor, routeInk } from '../src/metro-routes.js'

const network = JSON.parse(
  gunzipSync(readFileSync(new URL('../public/subway/network.gz', import.meta.url))),
)
const geometry = prepareLines(network)

test('network geometry groups reversed paths, keeps scheduled variants and anchors their stations', () => {
  assert.deepEqual(
    geometry.map((record) => record.route),
    allRoutes(network),
  )
  assert.deepEqual(['6X', '7X', 'FX', 'GS', 'FS', 'H'].map(canonicalRoute), [
    '6',
    '7',
    'F',
    'S',
    'S',
    'S',
  ])
  const count = geometry.reduce((sum, record) => sum + record.paths.length, 0)
  assert.ok(count < network.segments.length)
  const anchors = new Set(Object.values(network.stations).map(([, lon, lat]) => `${lat},${lon}`))
  for (const record of geometry) {
    assert.equal(record.color, routeColor(record.route))
    assert.equal(record.ink, routeInk(record.route))
    for (const line of linePaths(record, 15, true)) {
      assert.ok(anchors.has(line[0].join(',')))
      assert.ok(anchors.has(line.at(-1).join(',')))
      for (const [lat, lon] of line) assert.ok(lat > 40 && lat < 41 && lon > -74.5 && lon < -73.5)
    }
  }
})

test('different trunks share a corridor with screen-space separation only in all-lines mode', () => {
  const record = geometry.find((r) => r.paths.some((p) => p.lane))
  const i = record.paths.findIndex((p) => p.lane)
  const raw = linePaths(record, 14, false)[i]
  assert.deepEqual(
    raw,
    record.paths[i].points.map(([lon, lat]) => [lat, lon]),
  )
  const gap = (zoom) => {
    const lane = linePaths(record, zoom, true)[i]
    return Math.hypot(lane[1][1] - raw[0][1], lane[1][0] - raw[0][0])
  }
  assert.ok(Math.abs(gap(14) / gap(19) - 32) < 0.01)
})

test('station search retains separate stops at a complex and does not outrank civic codes', () => {
  const { rows } = subwayData(network)
  const matches = searchPlaces(rows, '14th Street Union Square')
  assert.deepEqual(matches.map((r) => r.id).sort(), ['635', 'L03', 'R20'])
  const civic = { kind: 'community', id: '302', label: 'Brooklyn 2' }
  assert.equal(searchPlaces([...rows, civic], '302')[0], civic)
  const map = { getZoom: () => 16, latLngToContainerPoint: (point) => point }
  const tap = { distanceTo: (point) => (point === matches[1].point ? 2 : 4) }
  assert.equal(stationAt(matches, map, tap), matches[1])
  assert.equal(stationAt(matches, map, { distanceTo: () => 16 }), undefined)
})

test('Leaflet layer uses one multi-polyline per route and focuses a single service', async () => {
  globalThis.window = {
    screen: {},
    devicePixelRatio: 1,
    addEventListener() {},
    removeEventListener() {},
  }
  globalThis.document = {
    documentElement: { style: {} },
    createElement: () => ({ style: {}, appendChild() {}, removeChild() {} }),
    addEventListener() {},
    removeEventListener() {},
  }
  try {
    const { default: L } = await import('leaflet')
    const { group, resize } = lineLayer(L, geometry, '', 14)
    resize(18)
    assert.ok(group instanceof L.LayerGroup)
    const layers = group.getLayers()
    assert.equal(layers.length, geometry.length * 2)
    assert.ok(layers.every((layer) => layer instanceof L.Polyline))
    assert.ok(layers.every((layer) => layer.options.interactive === false))
    assert.ok(layers.every((layer) => layer._map === undefined))
    assert.equal(layers[0].getLatLngs().length, geometry[0].paths.length)
    const lineColors = new Set(layers.map((layer) => layer.options.color))
    assert.ok(lineColors.has(routeColor('1')))
    assert.ok(lineColors.has(routeColor('N')))

    const focused = lineLayer(L, geometry, '6X', 14).group
    const focusedLayers = focused.getLayers()
    assert.equal(focusedLayers.length, geometry.length - 1 + 2)
    const selectedCasing = focusedLayers.at(-2),
      selectedLine = focusedLayers.at(-1)
    assert.equal(selectedCasing.options.color, routeInk('6'))
    assert.equal(selectedLine.options.color, routeColor('6'))
    assert.ok(selectedLine.options.weight > focusedLayers[0].options.weight)
    assert.ok(focusedLayers[0].options.opacity < selectedLine.options.opacity)
    assert.equal(selectedLine.options.interactive, false)
    assert.equal(focusedLayers.length - 2, geometry.length - 1)

    const entry = subwayData(network)
    subwayLayer(L, entry, '6', 14)
    assert.ok(entry.shown.every((s) => s.routes.includes('6')))
    assert.ok(entry.shown.some((s) => s.id === '635'))
    assert.ok(!entry.shown.some((s) => s.id === 'L03'))
    assert.equal(entry.markers.getLayers().length, entry.shown.length)
    subwayLayer(L, entry, '', 14)
    assert.equal(entry.shown.length, Object.keys(network.stations).length)
  } finally {
    delete globalThis.window
    delete globalThis.document
  }
})
